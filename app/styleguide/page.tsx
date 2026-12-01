import type { Metadata } from "next";
import { StyleguideDemo } from "./demo";

export const metadata: Metadata = { title: "Styleguide — All-In Inference" };

export default function StyleguidePage() {
  return <StyleguideDemo />;
}
