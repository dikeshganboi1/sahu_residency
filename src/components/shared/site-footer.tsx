import Link from "next/link";
import { Building2, Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { siteConfig } from "@/config/site";
import { getPublicSettings } from "@/modules/settings/public-queries";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Rooms", href: "/rooms" },
  { label: "Gallery", href: "/gallery" },
  { label: "About", href: "/about" },
  { label: "FAQs", href: "/faq" },
  { label: "Contact", href: "/contact" },
  { label: "Schedule a Visit", href: "/contact#visit" },
];

export async function SiteFooter() {
  const settings = await getPublicSettings();
  const hasDirectContact = Boolean(
    settings.phone || settings.whatsapp || settings.email
  );

  return (
    <footer className="border-t border-border bg-card text-foreground">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Building2 className="h-4 w-4" />
              </div>
              <span className="font-heading text-base font-semibold tracking-tight">
                {settings.name}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {settings.businessType}.
            </p>
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span>
                {settings.addressFull}
                {settings.pinCode ? ` - ${settings.pinCode}` : ""}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-foreground">
              Quick Links
            </h2>
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {quickLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-foreground">
              Contact
            </h2>
            {hasDirectContact ? (
              <ul className="space-y-2 text-sm text-muted-foreground">
                {settings.phone && (
                  <li className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-accent" />
                    <a
                      href={`tel:${settings.phone}`}
                      className="hover:text-foreground"
                    >
                      {settings.phone}
                    </a>
                  </li>
                )}
                {settings.whatsapp && (
                  <li className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-accent" />
                    <a
                      href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-foreground"
                    >
                      WhatsApp: {settings.whatsapp}
                    </a>
                  </li>
                )}
                {settings.email && (
                  <li className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-accent" />
                    <a
                      href={`mailto:${settings.email}`}
                      className="hover:text-foreground"
                    >
                      {settings.email}
                    </a>
                  </li>
                )}
              </ul>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Direct phone and WhatsApp details are being updated. Please use
                our{" "}
                <Link
                  href="/contact"
                  className="font-medium text-accent underline-offset-4 hover:underline"
                >
                  inquiry or visit request form
                </Link>{" "}
                to reach the property owner.
              </p>
            )}
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col items-start justify-between gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            &copy; {settings.name}. All rights reserved.
          </p>
          <p>
            {siteConfig.address.line1}, {settings.city}, {settings.state}
          </p>
        </div>
      </div>
    </footer>
  );
}
