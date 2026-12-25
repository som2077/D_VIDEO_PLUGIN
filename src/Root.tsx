import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { SlowEddieShort, SLOW_EDDIE_FRAMES } from "./videos/slow_eddie/SlowEddie";
import { SamuraiBombShort, SAMURAI_BOMB_FRAMES } from "./videos/samurai_bomb/SamuraiBomb";
import { NobelAcidShort, NOBEL_ACID_FRAMES } from "./videos/nobel_acid/NobelAcid";
import { Gta6FiveStarShort, GTA6_5STAR_FRAMES } from "./videos/gta6_5star/Gta6FiveStar";
import { Gta6PhoneShort, GTA6_PHONE_FRAMES } from "./videos/gta6_phone/Gta6Phone";
import { GtaHidingShort, GTA_HIDING_FRAMES } from "./videos/gta6_hiding/GtaHiding";
import { GtaMoneyShort, GTA_MONEY_FRAMES } from "./videos/gta6_money/GtaMoney";
import { DontLookBehindShort, DONT_LOOK_BEHIND_FRAMES } from "./videos/dont_look_behind/DontLookBehind";
import { WaterDoublingShort, WATER_DOUBLING_FRAMES } from "./videos/water_doubling/WaterDoubling";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="DontLookBehindShort"
      component={DontLookBehindShort}
      durationInFrames={DONT_LOOK_BEHIND_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="GtaMoneyShort"
      component={GtaMoneyShort}
      durationInFrames={GTA_MONEY_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="GtaHidingShort"
      component={GtaHidingShort}
      durationInFrames={GTA_HIDING_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="BridgeShort"
      component={BridgeShort}
      durationInFrames={BRIDGE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SlowEddieShort"
      component={SlowEddieShort}
      durationInFrames={SLOW_EDDIE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SamuraiBombShort"
      component={SamuraiBombShort}
      durationInFrames={SAMURAI_BOMB_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="NobelAcidShort"
      component={NobelAcidShort}
      durationInFrames={NOBEL_ACID_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Gta6FiveStarShort"
      component={Gta6FiveStarShort}
      durationInFrames={GTA6_5STAR_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Gta6PhoneShort"
      component={Gta6PhoneShort}
      durationInFrames={GTA6_PHONE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="WaterDoublingShort"
      component={WaterDoublingShort}
      durationInFrames={WATER_DOUBLING_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
