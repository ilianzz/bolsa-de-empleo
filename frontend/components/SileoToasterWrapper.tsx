"use client";

import { Toaster } from "sileo";
import "sileo/styles.css";

export default function SileoToasterWrapper() {
  return <Toaster position="top-center" options={{ duration: 3000 }} />;
}