import Link from "next/link";
import { HouseMessage } from "@/components/casino";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <HouseMessage sign="WRONG DOOR" title="This room doesn’t exist">
      <p>There&apos;s no page here. To play, use the table code on the big screen.</p>
      <Link href="/" className={buttonVariants({ size: "lg" })}>
        Back to the lobby
      </Link>
    </HouseMessage>
  );
}
