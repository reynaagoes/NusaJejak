import type {
  CulturalStoryDTO,
  ContributionDTO,
  DestinationCardDTO,
  EventSummaryDTO,
  RegistrationDTO,
  UserDTO,
} from "@nusajejak/shared";
import type {
  CulturalContribution,
  CulturalEvent,
  CulturalStory,
  Destination,
  EventRegistration,
  User,
} from "@prisma/client";

export const toUserDTO = (u: User): UserDTO => ({
  id: u.id,
  email: u.email,
  name: u.name,
  phone: u.phone,
  role: u.role,
  createdAt: u.createdAt.toISOString(),
});

export const toDestinationCard = (d: Destination): DestinationCardDTO => ({
  id: d.id,
  slug: d.slug,
  name: d.name,
  province: d.province,
  regency: d.regency,
  category: d.category,
  summary: d.summary,
  coverImageUrl: d.coverImageUrl,
  coverCredit: d.coverCredit,
  isSample: d.isSample,
  latitude: d.latitude,
  longitude: d.longitude,
});

export const toStoryDTO = (s: CulturalStory & { author: Pick<User, "name"> | null }): CulturalStoryDTO => ({
  id: s.id,
  title: s.title,
  body: s.body,
  source: s.source,
  imageUrl: s.imageUrl,
  authorName: s.author?.name ?? null,
  createdAt: s.createdAt.toISOString(),
});

export const toContributionDTO = (
  c: CulturalContribution & {
    destination: Pick<Destination, "id" | "name" | "slug">;
    contributor?: Pick<User, "id" | "name">;
  },
): ContributionDTO => ({
  id: c.id,
  title: c.title,
  body: c.body,
  source: c.source,
  imageUrl: c.imageUrl,
  status: c.status,
  reviewNote: c.reviewNote,
  createdAt: c.createdAt.toISOString(),
  destination: c.destination,
  ...(c.contributor ? { contributor: { id: c.contributor.id, name: c.contributor.name } } : {}),
});

export type EventWithRelations = CulturalEvent & {
  destination: Pick<Destination, "id" | "name" | "slug" | "province">;
  organizer: Pick<User, "id" | "name">;
};

export function toEventSummary(e: EventWithRelations, registeredCount: number, now = new Date()): EventSummaryDTO {
  const spotsLeft = e.capacity == null ? null : Math.max(0, e.capacity - registeredCount);
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    meetingPoint: e.meetingPoint,
    startAt: e.startAt.toISOString(),
    endAt: e.endAt.toISOString(),
    capacity: e.capacity,
    registeredCount,
    spotsLeft,
    status: e.status,
    isSample: e.isSample,
    registrationOpen: e.status === "PUBLISHED" && e.startAt > now && (spotsLeft === null || spotsLeft > 0),
    destination: e.destination,
    organizer: { id: e.organizer.id, name: e.organizer.name },
  };
}

export const toRegistrationDTO = (r: EventRegistration): RegistrationDTO => ({
  id: r.id,
  fullName: r.fullName,
  email: r.email,
  phone: r.phone,
  participants: r.participants,
  note: r.note,
  status: r.status,
  createdAt: r.createdAt.toISOString(),
});

export const eventInclude = {
  destination: { select: { id: true, name: true, slug: true, province: true } },
  organizer: { select: { id: true, name: true } },
} as const;
