import express, { type NextFunction, type Request, type Response, Router } from "express";
import { FREE } from "@/content/access";
import { SessionsBody, SettingsBody, VisitsBody, accessOf, addSessions, addVisits, everythingOf, hasPassword, readSessions, readSettings, readVisits, sweep, valid, validDays, writeSettings } from "../account";
import { whoIs } from "../auth";
import { onlyFromHere, refuse } from "../here";
import { mailMode } from "../mail";
import { ACCOUNTS, GOOGLE } from "../settings";

type User = NonNullable<Awaited<ReturnType<typeof whoIs>>>;
type Inside = Response<unknown, { user: User }>;

/** Lets only people who have signed in go on, and says who they are. */
const inside = async (req: Request, res: Inside, next: NextFunction) => {
  const user = await whoIs(req.get("cookie"));
  if (!user) return refuse(res, 401, "signed-out");
  res.locals.user = user;
  next();
};
/** JSON and nothing else, up to a size. It is read after knowing who sends it. */
const json = (limit: string) => express.json({ limit, strict: true, type: "application/json" });

export const meRoutes = Router()
  .use(onlyFromHere)

  /** Whether this site has accounts, who is asking and what is open to them. */
  .get("/", async (req, res) => {
    if (!ACCOUNTS) return void res.json({ accounts: false });
    const user = await whoIs(req.get("cookie"), (cookies) => cookies.length && res.setHeader("set-cookie", cookies));
    const [access, password] = user ? await Promise.all([accessOf(user.id), hasPassword(user.id)]) : [FREE, false];
    res.json({ accounts: true, google: !!GOOGLE, mail: mailMode !== null, user: user && { email: user.email, password }, access });
    void sweep();
  })

  // everything below belongs to somebody
  .use(inside)

  .get("/settings", async (_, res: Inside) => void res.json(await readSettings(res.locals.user.id)))
  .put("/settings", json("64kb"), async (req, res: Inside) => {
    const body = SettingsBody.safeParse(req.body);
    if (!body.success) return refuse(res, 400, "wrong");
    res.json({ at: await writeSettings(res.locals.user.id, body.data) });
  })

  .get("/sessions", async (req, res: Inside) => {
    const after = Number(req.query.after ?? 0);
    if (!Number.isSafeInteger(after) || after < 0) return refuse(res, 400, "wrong");
    res.json(await readSessions(res.locals.user.id, after));
  })
  .post("/sessions", json("256kb"), async (req, res: Inside) => {
    const body = SessionsBody.safeParse(req.body);
    if (!body.success) return refuse(res, 400, "wrong");
    await addSessions(res.locals.user.id, valid(body.data.sessions));
    res.json({ ok: true });
  })

  /** Takes the days that a browser knows and gives back the days of all of them. */
  .post("/visits", json("256kb"), async (req, res: Inside) => {
    const body = VisitsBody.safeParse(req.body);
    if (!body.success) return refuse(res, 400, "wrong");
    await addVisits(res.locals.user.id, validDays(body.data.days));
    res.json({ days: await readVisits(res.locals.user.id) });
  })

  /** A copy of everything kept about the person who asks. */
  .get("/export", async (_, res: Inside) => {
    const { id, email, createdAt } = res.locals.user;
    const all = await everythingOf(id);
    res.attachment("pomodoro.json").json({ email, since: createdAt, ...all });
  });
