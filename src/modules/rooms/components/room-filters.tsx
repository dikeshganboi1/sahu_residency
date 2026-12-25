"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PublicRoom } from "../types";
import { RoomCard } from "./room-card";

export function RoomFilters({ rooms }: { rooms: PublicRoom[] }) {
  const [roomType, setRoomType] = useState<string>("ALL");
  const [availability, setAvailability] = useState<string>("ALL");
  const [furnishing, setFurnishing] = useState<string>("ALL");
  const [maxRentInput, setMaxRentInput] = useState<string>("");

  const roomTypes = useMemo(() => {
    return Array.from(new Set(rooms.map((r) => r.roomType))).sort();
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const parsedMaxRentRupees = Number(maxRentInput);
    const hasMaxRent =
      maxRentInput.trim() !== "" &&
      Number.isFinite(parsedMaxRentRupees) &&
      parsedMaxRentRupees > 0;
    const maxRentPaise = hasMaxRent ? Math.round(parsedMaxRentRupees * 100) : null;

    return rooms.filter((room) => {
      if (roomType !== "ALL" && room.roomType !== roomType) return false;
      if (availability !== "ALL" && room.availabilityStatus !== availability) {
        return false;
      }
      if (furnishing !== "ALL" && room.furnishingStatus !== furnishing) {
        return false;
      }
      if (maxRentPaise !== null && room.monthlyRentPaise > maxRentPaise) {
        return false;
      }
      return true;
    });
  }, [rooms, roomType, availability, furnishing, maxRentInput]);

  function resetFilters() {
    setRoomType("ALL");
    setAvailability("ALL");
    setFurnishing("ALL");
    setMaxRentInput("");
  }

  const showFilters = rooms.length >= 4;

  return (
    <div className="space-y-8">
      {showFilters && (
        <Card className="bg-card">
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5">
              <Label htmlFor="filter-type">Room Type</Label>
              <Select
                value={roomType}
                onValueChange={(value) => setRoomType(value ?? "ALL")}
              >
                <SelectTrigger id="filter-type" className="w-full">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  {roomTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-availability">Availability</Label>
              <Select
                value={availability}
                onValueChange={(value) => setAvailability(value ?? "ALL")}
              >
                <SelectTrigger id="filter-availability" className="w-full">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="available_soon">Available Soon</SelectItem>
                  <SelectItem value="reserved">Reserved</SelectItem>
                  <SelectItem value="occupied">Occupied</SelectItem>
                  <SelectItem value="under_maintenance">
                    Under Maintenance
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-furnishing">Furnishing</Label>
              <Select
                value={furnishing}
                onValueChange={(value) => setFurnishing(value ?? "ALL")}
              >
                <SelectTrigger id="filter-furnishing" className="w-full">
                  <SelectValue placeholder="Any Furnishing" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Any Furnishing</SelectItem>
                  <SelectItem value="UNFURNISHED">Unfurnished</SelectItem>
                  <SelectItem value="SEMI_FURNISHED">Semi-Furnished</SelectItem>
                  <SelectItem value="FURNISHED">Furnished</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-max-rent">Max Monthly Rent (INR)</Label>
              <Input
                id="filter-max-rent"
                type="number"
                min={0}
                placeholder="Any budget"
                value={maxRentInput}
                onChange={(e) => setMaxRentInput(e.target.value)}
              />
            </div>

            <div className="flex items-end">
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                className="w-full"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {filteredRooms.length === 0 ? (
        <Card className="border-dashed bg-card">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="font-heading text-base font-semibold text-foreground">
              No rooms match your selected filters
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try adjusting or resetting your filters to view all published
              rooms.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="mt-4"
            >
              Reset Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRooms.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      )}
    </div>
  );
}
