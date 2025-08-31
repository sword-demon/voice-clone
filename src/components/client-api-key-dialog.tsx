"use client";

import { ApiKeyDialog } from "@/components/api-key-dialog";

interface ClientApiKeyDialogProps {
  trigger?: React.ReactNode;
  redirectPath?: string;
}

export function ClientApiKeyDialog({ trigger, redirectPath = "/models" }: ClientApiKeyDialogProps) {
  const handleSuccess = () => {
    window.location.href = redirectPath;
  };

  return <ApiKeyDialog trigger={trigger} onSuccess={handleSuccess} />;
}