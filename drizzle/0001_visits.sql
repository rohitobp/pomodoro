CREATE TABLE "visits" (
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	CONSTRAINT "visits_user_id_day_pk" PRIMARY KEY("user_id","day")
);
--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;