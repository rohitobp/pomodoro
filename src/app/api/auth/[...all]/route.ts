import { auth } from "@/server/auth";

const handle = (req: Request) => auth()?.handler(req) ?? Response.json({ error: "off" }, { status: 404 });
export { handle as GET, handle as POST };
