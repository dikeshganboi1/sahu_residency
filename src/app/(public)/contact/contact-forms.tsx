"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Info,
  MessageSquare,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const TIME_SLOTS = [
  "Morning (9:00 AM – 12:00 PM)",
  "Afternoon (12:00 PM – 4:00 PM)",
  "Evening (4:00 PM – 7:00 PM)",
] as const;

interface FormStatus {
  type: "success" | "error";
  message: string;
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

export function ContactForms() {
  const searchParams = useSearchParams();
  const referencedRoomSlug = searchParams.get("room")?.trim() || null;

  // General Inquiry state
  const [inqName, setInqName] = useState("");
  const [inqPhone, setInqPhone] = useState("");
  const [inqEmail, setInqEmail] = useState("");
  const [inqMessage, setInqMessage] = useState(() =>
    referencedRoomSlug
      ? `I would like to inquire about room "${referencedRoomSlug}".`
      : ""
  );
  const [inqHoneypot, setInqHoneypot] = useState("");
  const [inqSubmitting, setInqSubmitting] = useState(false);
  const [inqStatus, setInqStatus] = useState<FormStatus | null>(null);

  // Visit Request state
  const [visitName, setVisitName] = useState("");
  const [visitPhone, setVisitPhone] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [visitSlot, setVisitSlot] = useState<string>(TIME_SLOTS[0]);
  const [visitNotes, setVisitNotes] = useState(() =>
    referencedRoomSlug
      ? `Interested in viewing room "${referencedRoomSlug}".`
      : ""
  );
  const [visitHoneypot, setVisitHoneypot] = useState("");
  const [visitSubmitting, setVisitSubmitting] = useState(false);
  const [visitStatus, setVisitStatus] = useState<FormStatus | null>(null);

  async function handleInquirySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInqStatus(null);

    const trimmedName = inqName.trim();
    const trimmedPhone = inqPhone.trim();
    const trimmedEmail = inqEmail.trim();
    const trimmedMessage = inqMessage.trim();

    if (trimmedName.length < 2) {
      setInqStatus({
        type: "error",
        message: "Please enter your full name (at least 2 characters).",
      });
      return;
    }

    if (!isValidPhone(trimmedPhone)) {
      setInqStatus({
        type: "error",
        message: "Please enter a valid 10-digit phone number.",
      });
      return;
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setInqStatus({
        type: "error",
        message: "Please enter a valid email address or leave it blank.",
      });
      return;
    }

    if (trimmedMessage.length < 10) {
      setInqStatus({
        type: "error",
        message: "Please enter a message of at least 10 characters.",
      });
      return;
    }

    setInqSubmitting(true);
    try {
      const response = await fetch("/api/public/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          phone: trimmedPhone,
          email: trimmedEmail || null,
          message: trimmedMessage,
          roomSlug: referencedRoomSlug,
          honeypot: inqHoneypot,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setInqStatus({
          type: "error",
          message:
            data?.error ?? "Unable to submit inquiry. Please try again.",
        });
        return;
      }

      setInqStatus({
        type: "success",
        message:
          "Thank you! Your inquiry has been received by the owner of Sahu Residency.",
      });
      setInqName("");
      setInqPhone("");
      setInqEmail("");
      setInqMessage("");
    } catch {
      setInqStatus({
        type: "error",
        message: "Network error. Please try again.",
      });
    } finally {
      setInqSubmitting(false);
    }
  }

  async function handleVisitSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setVisitStatus(null);

    const trimmedName = visitName.trim();
    const trimmedPhone = visitPhone.trim();

    if (trimmedName.length < 2) {
      setVisitStatus({
        type: "error",
        message: "Please enter your full name (at least 2 characters).",
      });
      return;
    }

    if (!isValidPhone(trimmedPhone)) {
      setVisitStatus({
        type: "error",
        message: "Please enter a valid 10-digit phone number.",
      });
      return;
    }

    if (!visitDate) {
      setVisitStatus({
        type: "error",
        message: "Please select a preferred visit date.",
      });
      return;
    }

    setVisitSubmitting(true);
    try {
      const response = await fetch("/api/public/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          phone: trimmedPhone,
          preferredDate: visitDate,
          preferredTimeSlot: visitSlot,
          notes: visitNotes.trim() || null,
          roomSlug: referencedRoomSlug,
          honeypot: visitHoneypot,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setVisitStatus({
          type: "error",
          message:
            data?.error ?? "Unable to submit visit request. Please try again.",
        });
        return;
      }

      setVisitStatus({
        type: "success",
        message:
          "Your visit request has been submitted! Please note: a visit is only confirmed once approved by the owner.",
      });
      setVisitName("");
      setVisitPhone("");
      setVisitDate("");
      setVisitSlot(TIME_SLOTS[0]);
      setVisitNotes("");
    } catch {
      setVisitStatus({
        type: "error",
        message: "Network error. Please try again.",
      });
    } finally {
      setVisitSubmitting(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* General Inquiry Form */}
      <Card id="inquiry" className="scroll-mt-24 bg-card">
        <CardHeader>
          <div className="flex items-center gap-2 text-accent">
            <MessageSquare className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              General Inquiry
            </span>
          </div>
          <CardTitle className="font-heading text-xl">
            Send an Inquiry
          </CardTitle>
          <CardDescription>
            Ask about monthly stays, availability, or property policies.
          </CardDescription>
          {referencedRoomSlug && (
            <div className="pt-1">
              <Badge variant="secondary" className="gap-1.5 font-normal">
                <Building2 className="h-3.5 w-3.5 text-accent" />
                Referenced Room: {referencedRoomSlug}
              </Badge>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleInquirySubmit} noValidate className="space-y-4">
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={inqHoneypot}
              onChange={(e) => setInqHoneypot(e.target.value)}
              className="hidden"
            />

            <div className="space-y-1.5">
              <Label htmlFor="inq-name">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="inq-name"
                name="name"
                type="text"
                required
                placeholder="Your full name"
                value={inqName}
                onChange={(e) => setInqName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inq-phone">
                Phone Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="inq-phone"
                name="phone"
                type="tel"
                required
                placeholder="10-digit mobile number"
                value={inqPhone}
                onChange={(e) => setInqPhone(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inq-email">Email (Optional)</Label>
              <Input
                id="inq-email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={inqEmail}
                onChange={(e) => setInqEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inq-message">
                Message <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="inq-message"
                name="message"
                required
                rows={4}
                placeholder="Share your questions or preferred move-in timeline..."
                value={inqMessage}
                onChange={(e) => setInqMessage(e.target.value)}
              />
            </div>

            {inqStatus && (
              <div
                role="status"
                aria-live="polite"
                className={
                  inqStatus.type === "success"
                    ? "flex items-start gap-2 rounded-lg border border-status-available/30 bg-status-available/10 p-3 text-xs text-foreground"
                    : "flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                }
              >
                {inqStatus.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-available" />
                ) : (
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{inqStatus.message}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={inqSubmitting}
              className="w-full"
            >
              {inqSubmitting ? "Submitting..." : "Submit Inquiry"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Property Visit Request Form */}
      <Card id="visit" className="scroll-mt-24 bg-card">
        <CardHeader>
          <div className="flex items-center gap-2 text-accent">
            <Calendar className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Visit Request
            </span>
          </div>
          <CardTitle className="font-heading text-xl">
            Schedule a Property Visit
          </CardTitle>
          <CardDescription>
            Request an in-person walkthrough at Sahu Residency.
          </CardDescription>
          {referencedRoomSlug && (
            <div className="pt-1">
              <Badge variant="secondary" className="gap-1.5 font-normal">
                <Building2 className="h-3.5 w-3.5 text-accent" />
                Referenced Room: {referencedRoomSlug}
              </Badge>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-status-pending/30 bg-status-pending/10 p-3 text-xs leading-relaxed text-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-status-pending" />
            <span>
              Submitting this form requests a visit slot only—it does{" "}
              <strong>not</strong> confirm an appointment until approved by the
              property owner.
            </span>
          </div>

          <form onSubmit={handleVisitSubmit} noValidate className="space-y-4">
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={visitHoneypot}
              onChange={(e) => setVisitHoneypot(e.target.value)}
              className="hidden"
            />

            <div className="space-y-1.5">
              <Label htmlFor="visit-name">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="visit-name"
                name="name"
                type="text"
                required
                placeholder="Your full name"
                value={visitName}
                onChange={(e) => setVisitName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="visit-phone">
                Phone Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="visit-phone"
                name="phone"
                type="tel"
                required
                placeholder="10-digit mobile number"
                value={visitPhone}
                onChange={(e) => setVisitPhone(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="visit-date">
                  Preferred Date <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="visit-date"
                  name="preferredDate"
                  type="date"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="visit-slot">
                  Preferred Time Slot{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <select
                  id="visit-slot"
                  name="preferredTimeSlot"
                  value={visitSlot}
                  onChange={(e) => setVisitSlot(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="visit-notes">Notes (Optional)</Label>
              <Textarea
                id="visit-notes"
                name="notes"
                rows={3}
                placeholder="Any specific requirements or questions for your visit..."
                value={visitNotes}
                onChange={(e) => setVisitNotes(e.target.value)}
              />
            </div>

            {visitStatus && (
              <div
                role="status"
                aria-live="polite"
                className={
                  visitStatus.type === "success"
                    ? "flex items-start gap-2 rounded-lg border border-status-available/30 bg-status-available/10 p-3 text-xs text-foreground"
                    : "flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                }
              >
                {visitStatus.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-available" />
                ) : (
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{visitStatus.message}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={visitSubmitting}
              className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
            >
              {visitSubmitting ? "Submitting..." : "Request Property Visit"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
