/** Text-free facts and picture paths used by the homepage. The scan results are what the app itself answered. */
import type { CropId } from '../../models/types';

export type ScanClass = 'early' | 'healthy' | 'late';

/** One real scan of a demo photo. "Scan this same leaf" opens this very photo, so people can check it. */
export const SCAN = {
  photo: '/home/leaf.webp',
  heat: '/home/leaf-ai.webp',
  scanUrl: '/demo/potato/early-blight-02-outdoor.webp',
  crop: 'potato' as CropId,
  leafConfidence: '93.8%',
  confidence: '98.9%',
  classes: [['early', 98.9], ['healthy', 0.9], ['late', 0.2]] as [ScanClass, number][],
  /** MobileSAM's outline of the leaf, on a 1000 x 750 picture. */
  mask: 'M0 0L0 388L4 396L4 402L0 406L0 449L10 475L20 477L35 469L51 471L66 465L113 467L123 477L127 507L108 530L110 537L118 545L160 555L181 552L208 563L227 576L240 579L256 590L272 596L304 626L330 622L379 629L456 654L464 662L472 680L487 691L515 694L537 677L571 695L635 684L675 687L716 702L739 732L753 742L999 742L999 0Z',
};

/** Textures for the 3D leaf: colour, bumps, and data (leaf edge, MobileSAM mask, Grad-CAM heat). */
export const LEAF_3D = {
  color: '/home/leaf3d.webp',
  colorSmall: '/home/leaf3d-s.webp',
  relief: '/home/leaf-relief.webp',
  data: '/home/leaf-data.webp',
  soft: '/home/leaf-soft.webp',
  /** Leaf box found by YOLO11n: left, top, right, bottom. */
  box: [6, 6, 994, 712],
};

/** Leaf edge for the flat (no WebGL) version. */
export const LEAF_EDGE = 'M3 209C22 198 42 186 58 172C84 154 100 128 118 108C138 86 168 64 196 50C228 34 262 18 298 0L868 0C880 12 884 28 884 44C884 56 886 66 896 72C924 84 960 90 1000 106L1000 608C968 624 930 634 892 644C840 658 780 662 726 670C670 678 612 682 556 677C500 670 446 652 398 634C346 618 296 594 254 566C214 540 178 512 156 484C134 456 118 428 106 398C92 364 78 334 62 304C46 274 26 238 3 209Z';

export interface HomeCrop { id: CropId; photo: string; sure: string }

/** Answers from the app's own pipeline, re-run on 2026-12-22 on the photos in public/demo and public/samples. Re-check after any model change. */
export const HOME_CROPS: HomeCrop[] = [
  { id: 'tomato', photo: '/home/crop-tomato.webp', sure: '97.5%' },
  { id: 'potato', photo: '/home/crop-potato.webp', sure: '98.9%' },
  { id: 'banana', photo: '/home/crop-banana.webp', sure: '94.1%' },
  { id: 'chilli', photo: '/home/crop-chilli.webp', sure: '98.7%' },
  { id: 'maize', photo: '/home/crop-maize.webp', sure: '88.6%' },
];

export type TestKey = 'tomatoField' | 'tomatoPakistan' | 'potatoTanzania' | 'potatoPlantdoc' | 'bananaTanzania' | 'maizeChina' | 'chilliMixed';

/**
 * Measured results for the models as shipped, on photos kept out of training (chilli: a third-party model whose
 * training photos are unknown). Never edit a number without a new test report. Sources, all in docs/:
 * - tomato: eval/multiview_check.md (68 of the 98 field photos, 84 of 84 lab), TOMATO_FIELD_CANDIDATE_RESULTS_2026-12-03.md (Pakistan 121 of 323)
 * - potato: eval/potato_tanzania_check.md   - banana, maize: eval/multiview_check.md
 * - chilli: AUDIT_MOBILE_CHATBOT_MODELS_2026-12-03.md, section 4.2
 */
export const ACCURACY: { crop: CropId; tests: { key: TestKey; right: number; total: number }[] }[] = [
  { crop: 'banana', tests: [{ key: 'bananaTanzania', right: 1233, total: 1241 }] },
  { crop: 'potato', tests: [{ key: 'potatoTanzania', right: 224, total: 230 }, { key: 'potatoPlantdoc', right: 35, total: 52 }] },
  { crop: 'maize', tests: [{ key: 'maizeChina', right: 152, total: 200 }] },
  { crop: 'tomato', tests: [{ key: 'tomatoField', right: 68, total: 98 }, { key: 'tomatoPakistan', right: 121, total: 323 }] },
  { crop: 'chilli', tests: [{ key: 'chilliMixed', right: 31, total: 81 }] },
];
export const REPORTS_URL = 'https://github.com/JTX7HD/leafsight/tree/main/docs';
