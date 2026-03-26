export interface ConstellationPoint {
  x: number;
  y: number;
  size?: number;
}

export interface ConstellationData {
  name: string;
  chineseName: string;
  meaning: string;
  points: ConstellationPoint[];
  connections: [number, number][];
}

export const ZI_WEI_STARS: ConstellationData[] = [
  {
    name: "Zi Wei",
    chineseName: "紫微",
    meaning: "The Emperor Star. Represents leadership, authority, and nobility.",
    points: [
      { x: 50, y: 20, size: 4 },
      { x: 30, y: 40 },
      { x: 70, y: 40 },
      { x: 50, y: 60 },
      { x: 50, y: 85 }
    ],
    connections: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]]
  },
  {
    name: "Tian Ji",
    chineseName: "天机",
    meaning: "The Advisor Star. Represents intelligence, strategy, and adaptability.",
    points: [
      { x: 20, y: 30 },
      { x: 50, y: 30, size: 3 },
      { x: 80, y: 30 },
      { x: 50, y: 70 }
    ],
    connections: [[0, 1], [1, 2], [1, 3]]
  },
  {
    name: "Tai Yang",
    chineseName: "太阳",
    meaning: "The Sun Star. Represents brightness, generosity, and public service.",
    points: [
      { x: 50, y: 50, size: 5 },
      { x: 20, y: 20 },
      { x: 80, y: 20 },
      { x: 20, y: 80 },
      { x: 80, y: 80 }
    ],
    connections: [[0, 1], [0, 2], [0, 3], [0, 4]]
  },
  {
    name: "Wu Qu",
    chineseName: "武曲",
    meaning: "The Finance Star. Represents wealth, determination, and hard work.",
    points: [
      { x: 30, y: 20 },
      { x: 70, y: 20 },
      { x: 30, y: 80 },
      { x: 70, y: 80, size: 3 }
    ],
    connections: [[0, 1], [1, 3], [3, 2], [2, 0]]
  },
  {
    name: "Tian Tong",
    chineseName: "天同",
    meaning: "The Lucky Star. Represents harmony, enjoyment, and emotional well-being.",
    points: [
      { x: 50, y: 20 },
      { x: 30, y: 50 },
      { x: 70, y: 50 },
      { x: 50, y: 80, size: 3 }
    ],
    connections: [[0, 1], [0, 2], [1, 3], [2, 3]]
  },
  {
    name: "Lian Zhen",
    chineseName: "廉贞",
    meaning: "The Judge Star. Represents integrity, ambition, and artistic talent.",
    points: [
      { x: 50, y: 15, size: 3 },
      { x: 20, y: 45 },
      { x: 80, y: 45 },
      { x: 50, y: 75 }
    ],
    connections: [[0, 1], [0, 2], [1, 3], [2, 3], [1, 2]]
  },
  {
    name: "Tian Fu",
    chineseName: "天府",
    meaning: "The Treasury Star. Represents stability, resourcefulness, and protection.",
    points: [
      { x: 20, y: 20 },
      { x: 80, y: 20 },
      { x: 50, y: 50, size: 4 },
      { x: 20, y: 80 },
      { x: 80, y: 80 }
    ],
    connections: [[0, 1], [1, 4], [4, 3], [3, 0], [0, 2], [1, 2], [3, 2], [4, 2]]
  },
  {
    name: "Tai Yin",
    chineseName: "太阴",
    meaning: "The Moon Star. Represents intuition, wealth, and feminine energy.",
    points: [
      { x: 50, y: 20 },
      { x: 20, y: 50, size: 3 },
      { x: 50, y: 80 },
      { x: 80, y: 50 }
    ],
    connections: [[0, 1], [1, 2], [2, 3], [3, 0]]
  },
  {
    name: "Tan Lang",
    chineseName: "贪狼",
    meaning: "The Greedy Wolf Star. Represents desire, social skills, and spirituality.",
    points: [
      { x: 50, y: 10, size: 3 },
      { x: 30, y: 30 },
      { x: 70, y: 30 },
      { x: 30, y: 70 },
      { x: 70, y: 70 },
      { x: 50, y: 90 }
    ],
    connections: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]]
  },
  {
    name: "Ju Men",
    chineseName: "巨门",
    meaning: "The Great Gate Star. Represents communication, research, and hidden potential.",
    points: [
      { x: 20, y: 20 },
      { x: 20, y: 80 },
      { x: 80, y: 80, size: 4 },
      { x: 80, y: 20 }
    ],
    connections: [[0, 1], [1, 2], [2, 3]]
  },
  {
    name: "Tian Xiang",
    chineseName: "天相",
    meaning: "The General Star. Represents loyalty, service, and administrative skills.",
    points: [
      { x: 50, y: 10 },
      { x: 20, y: 40 },
      { x: 80, y: 40 },
      { x: 50, y: 70, size: 3 },
      { x: 50, y: 95 }
    ],
    connections: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]]
  },
  {
    name: "Tian Liang",
    chineseName: "天梁",
    meaning: "The Sage Star. Represents wisdom, longevity, and problem-solving.",
    points: [
      { x: 50, y: 20, size: 4 },
      { x: 30, y: 50 },
      { x: 70, y: 50 },
      { x: 50, y: 80 }
    ],
    connections: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]]
  },
  {
    name: "Qi Sha",
    chineseName: "七杀",
    meaning: "The Seven Kills Star. Represents courage, decisiveness, and transformation.",
    points: [
      { x: 10, y: 50 },
      { x: 50, y: 10, size: 3 },
      { x: 90, y: 50 },
      { x: 50, y: 90 }
    ],
    connections: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]]
  },
  {
    name: "Po Jun",
    chineseName: "破军",
    meaning: "The Army Breaker Star. Represents innovation, destruction, and new beginnings.",
    points: [
      { x: 20, y: 10 },
      { x: 50, y: 40, size: 3 },
      { x: 80, y: 10 },
      { x: 50, y: 90 }
    ],
    connections: [[0, 1], [1, 2], [1, 3]]
  }
];
