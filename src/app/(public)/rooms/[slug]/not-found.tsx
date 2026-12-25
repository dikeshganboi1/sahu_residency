import Link from "next/link";
import { ArrowLeft, Building2, MessageSquare } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export default function RoomNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Card className="border-dashed bg-card">
        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Room Not Found
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            This room listing is either unavailable or has not been published
            yet. Return to the rooms directory or contact the owner directly.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/rooms"
              className={buttonVariants({ variant: "outline" })}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Rooms
            </Link>
            <Link
              href="/contact"
              className={cn(
                buttonVariants({ variant: "default" }),
                "bg-accent text-accent-foreground hover:bg-accent/90"
              )}
            >
              <MessageSquare className="h-4 w-4" />
              Contact Owner
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
