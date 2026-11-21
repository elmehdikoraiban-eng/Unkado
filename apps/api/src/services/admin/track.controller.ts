import { Body, Controller, HttpCode, Inject, Post, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import { TrackInput, type User } from "@mamanona/shared";
import type { z } from "zod";
import { CurrentUser, Viewer } from "../../common/guards";
import { Zod } from "../../common/http";
import { Tracking } from "../../common/tracking";

/** Pages vues et clics envoyés par le site (navigator.sendBeacon) ; la personne connectée est reliée à son compte. */
@Controller("track")
export class TrackController {
  constructor(@Inject(Tracking) private readonly tracking: Tracking) {}

  @Post()
  @HttpCode(204)
  @UseGuards(Viewer)
  async track(@Body(new Zod(TrackInput)) v: z.infer<typeof TrackInput>, @Req() req: Request, @CurrentUser() user: User | null) {
    await this.tracking.record(req, v, user?.id ?? null);
  }
}
