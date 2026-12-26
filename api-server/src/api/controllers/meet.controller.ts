import { Request, Response } from "express";
import systemConfig from "../../platform/config";
import { BadRequestError, ForbiddenError, UnauthorizedError } from "../../platform/utils/AppError";
import { asyncHandler } from "../../platform/utils/asyncHandler";
import { meetQueue, REPLY_MODES } from "../../platform/queues";
import { knownNames } from "../../domain/meetings/vocabulary";
import { assertMeetingQuota } from "../../domain/auth/quota";

export const joinMeet = asyncHandler(async (req: Request, res: Response) => {
  const ownerId = req.userId;
  if (!ownerId) throw new UnauthorizedError();

  if (!systemConfig.MANUAL_JOIN_ENABLED) {
    throw new ForbiddenError("Manual recording is disabled on this instance.");
  }

  const { url, botName, maxDurationMinutes, title, replies = "off", liveNotes } = req.body;
  if (!url) throw new BadRequestError("Meeting URL is required");
  if (title != null && typeof title !== "string") throw new BadRequestError("title must be a string");
  if (title?.length > 200) throw new BadRequestError("title too long");
  if (!REPLY_MODES.includes(replies)) throw new BadRequestError(`replies must be one of ${REPLY_MODES.join(", ")}`);
  await assertMeetingQuota(ownerId);

  const job = await meetQueue.add("join-meet", {
    url,
    botName: botName || "Zoey",
    maxDurationMinutes: maxDurationMinutes || null,
    ownerId,
    title: title?.trim() || null,
    replies,
    liveNotes: liveNotes === true,
    knownNames: replies !== "off" || liveNotes === true ? await knownNames(ownerId) : [],
    scheduledStartMs: null,
    calendarScheduleId: null,
  });

  res.status(200).json({
    message: "Bot dispatched to join meeting",
    jobId: job.id,
  });
});
