"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { NewCaseDialog } from "@/components/dashboard/new-case-dialog";

export function CreateFirstCaseButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>+ New Case</Button>
      <NewCaseDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
