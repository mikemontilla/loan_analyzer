import { render, type RenderOptions } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement, ReactNode } from "react";
import { APP_LOCALE } from "@/lib/i18n/config";
import messages from "@/messages/es-CO.json";

function Providers({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider locale={APP_LOCALE} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}

export function renderWithIntl(ui: ReactElement, options?: Omit<RenderOptions, "wrapper">) {
  return render(ui, { wrapper: Providers, ...options });
}
