import { redirect } from "next/navigation";
import { currentPlayer } from "@/lib/auth";

export default async function HomePage() {
  redirect((await currentPlayer()) ? "/rivalries" : "/sign-in");
}
