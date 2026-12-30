import Dice from "../math/DiceProbabilityLab.vue";
import Card from "../math/CardProbabilityLab.vue";
import Expected from "../math/ExpectedValueLab.vue";
import Color from "../design/ColorLab.vue";
import Type from "../design/TypeLab.vue";
import Gestalt from "../design/GestaltLab.vue";
import Principle from "../design/PrincipleLab.vue";
import Motion from "../design/MotionLab.vue";
import Doherty from "../design/DohertyLab.vue";
import Eval from "../ai/EvalMatrixLab.vue";
import SQL from "../ai/SqlJoinLab.vue";
import Attention from "../ai/AttentionLab.vue";
import Exposure from "../photography/ExposureLab.vue";
import Meter from "../photography/MeteringLab.vue";
import Composition from "../photography/CompositionLab.vue";
import WB from "../photography/WhiteBalanceLab.vue";
import Raw from "../photography/RawJpegLab.vue";
const design = "设计原则",
  photo = "摄影基础",
  board = "桌游中的概率与统计";
export const labs = [
  ["骰子概率分布", "数学", "chart-no-axes-combined", Dice, board],
  ["色彩搭配", "设计", "paintbrush", Color, "色彩理论"],
  ["曝光三要素", "影像", "camera", Exposure, photo],
  ["注意力机制", "AI", "network", Attention, "机器学习数学基础"],
  ["SQL 连接", "计算机", "columns-2", SQL, "SQL与数据建模"],
  ["应用评测矩阵", "AI", "bot", Eval, "应用评测"],
  ["抽牌概率", "数学", "layers-3", Card, board],
  ["期望值", "数学", "calculator", Expected, board],
  ["排版设计", "设计", "a-large-small", Type, "排版设计"],
  ["格式塔原则", "设计", "images", Gestalt, design],
  ["费茨定律", "设计", "mouse-pointer-2", Principle, design, "fitts"],
  ["希克定律", "设计", "timer", Principle, design, "hick"],
  ["多尔蒂门槛", "设计", "clock-3", Doherty, "多尔蒂门槛"],
  ["动效设计", "设计", "play", Motion, "动效设计"],
  ["测光模式", "影像", "camera", Meter, photo],
  ["画面构图", "影像", "images", Composition, photo],
  ["白平衡", "影像", "sun", WB, photo],
  ["RAW 与 JPEG", "影像", "images", Raw, photo],
];
