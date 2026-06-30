// 题库数据 - PEP 四年级下册

const UNITS = {
  1: { name: 'Class Rules', cn: '班级规则' },
  2: { name: 'Family Rules', cn: '家庭规则' },
  3: { name: 'Time for School', cn: '上学作息' },
  4: { name: 'Going Shopping', cn: '购物' },
  5: { name: 'Farms and Us', cn: '农场与我们' },
  6: { name: 'From Farm to Table', cn: '农场到餐桌' }
};

// 单词数据
const VOCAB = [
  // Unit 1 - Class Rules
  { en: 'class', cn: '课；班级', u: 1 },
  { en: 'rule', cn: '规则；规章', u: 1 },
  { en: 'late', cn: '迟到', u: 1 },
  { en: 'hurry up', cn: '快点；赶快', u: 1 },
  { en: 'ready', cn: '准备好', u: 1 },
  { en: 'sorry', cn: '对不起', u: 1 },
  { en: 'classroom', cn: '教室', u: 1 },
  { en: 'tidy', cn: '整洁的；整理', u: 1 },
  { en: 'turn off', cn: '关掉', u: 1 },
  { en: 'light', cn: '灯；光', u: 1 },
  { en: 'blackboard', cn: '黑板', u: 1 },
  { en: 'desk', cn: '书桌', u: 1 },
  { en: 'chair', cn: '椅子', u: 1 },
  { en: 'door', cn: '门', u: 1 },
  { en: 'window', cn: '窗', u: 1 },
  { en: 'fan', cn: '风扇', u: 1 },
  { en: 'music', cn: '音乐', u: 1 },
  { en: 'hand out', cn: '分发', u: 1 },
  { en: 'workbook', cn: '练习册', u: 1 },
  { en: 'understand', cn: '理解', u: 1 },
  { en: 'when', cn: '当…时', u: 1 },
  { en: 'first', cn: '首先', u: 1 },
  { en: 'think', cn: '想；思考', u: 1 },
  { en: 'wall', cn: '墙', u: 1 },
  { en: 'newspaper', cn: '报纸', u: 1 },
  // Unit 2 - Family Rules
  { en: 'watch', cn: '看', u: 2 },
  { en: 'TV', cn: '电视', u: 2 },
  { en: 'homework', cn: '家庭作业', u: 2 },
  { en: 'run', cn: '跑', u: 2 },
  { en: 'living room', cn: '客厅', u: 2 },
  { en: 'safe', cn: '安全的', u: 2 },
  { en: 'word', cn: '言语；单词', u: 2 },
  { en: 'wash', cn: '洗', u: 2 },
  { en: 'helpful', cn: '有帮助的', u: 2 },
  { en: 'loud', cn: '吵闹的', u: 2 },
  { en: 'sleep', cn: '睡觉', u: 2 },
  { en: 'bedroom', cn: '卧室', u: 2 },
  { en: 'kitchen', cn: '厨房', u: 2 },
  { en: 'study', cn: '书房', u: 2 },
  { en: 'bathroom', cn: '浴室', u: 2 },
  { en: 'work', cn: '工作', u: 2 },
  { en: 'hard', cn: '努力地', u: 2 },
  { en: 'dear', cn: '亲爱的', u: 2 },
  { en: 'feel', cn: '觉得', u: 2 },
  { en: 'take', cn: '买下', u: 2 },
  // Unit 3 - Time for School
  { en: 'over', cn: '结束', u: 3 },
  { en: 'kid', cn: '小孩', u: 3 },
  { en: 'dinner', cn: '正餐', u: 3 },
  { en: 'art', cn: '美术', u: 3 },
  { en: 'lunch', cn: '午餐', u: 3 },
  { en: 'maths', cn: '数学', u: 3 },
  { en: 'get up', cn: '起床', u: 3 },
  { en: 'go to school', cn: '上学', u: 3 },
  { en: 'go home', cn: '回家', u: 3 },
  { en: 'go to bed', cn: '上床睡觉', u: 3 },
  { en: 'want', cn: '想要', u: 3 },
  { en: 'clock', cn: '时钟', u: 3 },
  { en: 'just', cn: '只是', u: 3 },
  { en: 'minute', cn: '分钟', u: 3 },
  // Unit 4 - Going Shopping
  { en: 'trousers', cn: '裤子', u: 4 },
  { en: 'pair', cn: '一条/一副', u: 4 },
  { en: 'clothes', cn: '衣服', u: 4 },
  { en: 'those', cn: '那些', u: 4 },
  { en: 'shorts', cn: '短裤', u: 4 },
  { en: 'jacket', cn: '夹克衫', u: 4 },
  { en: 'skirt', cn: '裙子', u: 4 },
  { en: 'follow', cn: '遵循', u: 4 },
  { en: 'expensive', cn: '昂贵的', u: 4 },
  { en: 'cheap', cn: '便宜的', u: 4 },
  { en: 'shoe', cn: '鞋', u: 4 },
  { en: 'beautiful', cn: '美丽的', u: 4 },
  { en: 'hat', cn: '帽子', u: 4 },
  { en: 'sunglasses', cn: '太阳镜', u: 4 },
  { en: 'free', cn: '免费的', u: 4 },
  { en: 'large', cn: '大号的', u: 4 },
  { en: 'size', cn: '尺码', u: 4 },
  { en: 'list', cn: '清单', u: 4 },
  { en: 'try on', cn: '试穿', u: 4 },
  { en: 'any', cn: '任何的', u: 4 },
  // Unit 5 - Farms and Us
  { en: 'cow', cn: '奶牛', u: 5 },
  { en: 'horse', cn: '马', u: 5 },
  { en: 'sheep', cn: '羊；绵羊', u: 5 },
  { en: 'pig', cn: '猪', u: 5 },
  { en: 'chicken', cn: '鸡', u: 5 },
  { en: 'tomato', cn: '西红柿', u: 5 },
  { en: 'bee', cn: '蜜蜂', u: 5 },
  { en: 'mouse', cn: '老鼠(复:mice)', u: 5 },
  { en: 'carrot', cn: '胡萝卜', u: 5 },
  { en: 'potato', cn: '土豆', u: 5 },
  { en: 'green bean', cn: '青刀豆', u: 5 },
  { en: 'can', cn: '金属罐', u: 5 },
  { en: 'a box of', cn: '一盒', u: 5 },
  // Unit 6 - Farm to Table
  { en: 'feed', cn: '饲养', u: 6 },
  { en: 'pass', cn: '给；递', u: 6 },
  { en: 'pick', cn: '采；摘', u: 6 },
  { en: 'milk', cn: '挤奶', u: 6 },
  { en: 'knife', cn: '刀', u: 6 },
  { en: 'fork', cn: '餐叉', u: 6 },
  { en: 'chopstick', cn: '筷子', u: 6 },
  { en: 'waste', cn: '浪费', u: 6 },
  { en: 'food', cn: '食物', u: 6 },
  { en: 'delicious', cn: '美味的', u: 6 },
  { en: 'clear the table', cn: '收拾餐桌', u: 6 },
  { en: 'set the table', cn: '摆放餐具', u: 6 },
  { en: 'bowl', cn: '碗', u: 6 },
  { en: 'spoon', cn: '勺；匙', u: 6 },
  { en: 'supermarket', cn: '超市', u: 6 },
  { en: 'week', cn: '周；星期', u: 6 },
  { en: 'salad', cn: '蔬菜沙拉', u: 6 },
  { en: 'herself', cn: '她自己', u: 6 }
];

// 数字词汇
const NUMBERS = [
  { en: 'one', cn: '一', u: 3 }, { en: 'two', cn: '二', u: 3 },
  { en: 'three', cn: '三', u: 3 }, { en: 'four', cn: '四', u: 3 },
  { en: 'five', cn: '五', u: 3 }, { en: 'six', cn: '六', u: 3 },
  { en: 'seven', cn: '七', u: 3 }, { en: 'eight', cn: '八', u: 3 },
  { en: 'nine', cn: '九', u: 3 }, { en: 'ten', cn: '十', u: 3 },
  { en: 'eleven', cn: '十一', u: 3 }, { en: 'twelve', cn: '十二', u: 3 },
  { en: 'thirteen', cn: '十三', u: 3 }, { en: 'fourteen', cn: '十四', u: 3 },
  { en: 'fifteen', cn: '十五', u: 3 }, { en: 'sixteen', cn: '十六', u: 3 },
  { en: 'seventeen', cn: '十七', u: 3 }, { en: 'eighteen', cn: '十八', u: 3 },
  { en: 'nineteen', cn: '十九', u: 3 }, { en: 'twenty', cn: '二十', u: 3 },
  { en: 'thirty', cn: '三十', u: 3 }, { en: 'forty', cn: '四十', u: 3 },
  { en: 'fifty', cn: '五十', u: 3 }, { en: 'sixty', cn: '六十', u: 3 },
  { en: 'seventy', cn: '七十', u: 3 }, { en: 'eighty', cn: '八十', u: 3 },
  { en: 'ninety', cn: '九十', u: 3 }, { en: 'hundred', cn: '百', u: 3 }
];

// 句型数据
const SENTENCES = [
  // Unit 1
  { en: "Hurry up! Don't be late for class!", cn: '快点！上课别迟到！', u: 1 },
  { en: 'Keep the classroom clean.', cn: '保持教室清洁。', u: 1 },
  { en: "Don't eat in class.", cn: '别在课堂上吃东西。', u: 1 },
  { en: 'Put up your hand to speak.', cn: '举手发言。', u: 1 },
  { en: 'Turn off the lights after school.', cn: '放学后关灯。', u: 1 },
  { en: "Who's on duty today?", cn: '今天谁值日？', u: 1 },
  { en: 'Excuse me?', cn: '请再说一次？', u: 1 },
  { en: 'I can put back the desks and chairs.', cn: '我可以把桌椅放回原位。', u: 1 },
  // Unit 2
  { en: "Mum, can I watch TV?", cn: '妈妈，我能看电视吗？', u: 2 },
  { en: 'You have to do your homework first.', cn: '你得先做作业。', u: 2 },
  { en: "Don't run in the living room. It's not safe.", cn: '别在客厅跑，不安全。', u: 2 },
  { en: "Don't be so loud!", cn: '别这么大声！', u: 2 },
  { en: "Be careful! Don't touch hot things.", cn: '小心！别碰烫的东西。', u: 2 },
  { en: 'Where is Amy? Is she in the study?', cn: '艾米在哪？她在书房吗？', u: 2 },
  // Unit 3
  { en: 'What time is it?', cn: '几点了？', u: 3 },
  { en: "It's 5 o'clock.", cn: '现在五点了。', u: 3 },
  { en: "It's time for dinner.", cn: '该吃晚饭了。', u: 3 },
  { en: "It's time to get up.", cn: '该起床了。', u: 3 },
  { en: 'Time to go home, kids.', cn: '孩子们，该回家了。', u: 3 },
  { en: 'Have a nice day!', cn: '祝你一天愉快！', u: 3 },
  // Unit 4
  { en: 'Can I buy a new pair?', cn: '我能买条新的吗？', u: 4 },
  { en: "Sure. Let's go to the clothes shop.", cn: '当然，我们去服装店。', u: 4 },
  { en: 'Can I help you?', cn: '要帮忙吗？', u: 4 },
  { en: 'I like this pink dress.', cn: '我喜欢这件粉色长裙。', u: 4 },
  { en: 'How much is it?', cn: '多少钱？', u: 4 },
  { en: "How much are they?", cn: '它们多少钱？', u: 4 },
  { en: "That's expensive!", cn: '太贵了！', u: 4 },
  { en: "That's cheap!", cn: '太便宜了！', u: 4 },
  { en: "Let's take it.", cn: '我们买下它吧。', u: 4 },
  // Unit 5
  { en: 'What animals do you have on the farm?', cn: '农场上有什么动物？', u: 5 },
  { en: 'I have a lot of animals.', cn: '我养了很多动物。', u: 5 },
  { en: 'How many cows do you have?', cn: '你有多少头奶牛？', u: 5 },
  { en: 'What are these?', cn: '这些是什么？', u: 5 },
  { en: "They're tomatoes.", cn: '这些是西红柿。', u: 5 },
  { en: 'What are those?', cn: '那些是什么？', u: 5 },
  { en: "They're bee boxes.", cn: '那些是蜂箱。', u: 5 },
  { en: 'How fresh!', cn: '真新鲜啊！', u: 5 },
  // Unit 6
  { en: "Let's feed the chickens.", cn: '我们喂鸡吧。', u: 6 },
  { en: 'Can you please pass me the vegetables?', cn: '请把蔬菜递给我好吗？', u: 6 },
  { en: 'Would you like a knife and fork?', cn: '你们需要刀叉吗？', u: 6 },
  { en: 'No, thank you. I can use chopsticks.', cn: '不用，谢谢。我会用筷子。', u: 6 },
  { en: "Don't waste food, please.", cn: '请不要浪费食物。', u: 6 },
  { en: "Let's clear the table.", cn: '我们收拾餐桌吧。', u: 6 },
  { en: "Let's set the table.", cn: '我们摆放餐具吧。', u: 6 }
];

// 语音数据
const PHONICS = {
  ar: {
    sound: '/ɑː/',
    words: ['far', 'farm', 'hard', 'car', 'arm', 'card', 'park'],
    example: 'I draw a farmer on a card.'
  },
  er: {
    sound: '/ə/',
    words: ['brother', 'sister', 'dinner', 'winter', 'water', 'after', 'clever', 'under', 'computer', 'eraser'],
    example: 'Father is reading a newspaper.'
  },
  or: {
    sound: '/ɔː/ /ɜː/',
    words: ['horse', 'fork', 'sport', 'short', 'world', 'work', 'word', 'worth', 'ford'],
    example: 'I ride my horse to help others.'
  },
  ir: {
    sound: '/ɜː/',
    words: ['bird', 'skirt', 'girl', 'shirt', 'first', 'dirty'],
    example: 'A girl buys a pretty skirt.'
  },
  ur: {
    sound: '/ɜː/',
    words: ['hurt', 'fur', 'nurse', 'turn', 'Thursday', 'purple'],
    example: 'She sees a bird — it\'s hurt.'
  },
  air: {
    sound: '/eə/',
    words: ['fair', 'hair', 'chair', 'air', 'pair', 'stairs'],
    example: 'A boy with fair hair sits down on his chair.'
  },
  ear: {
    sound: '/ɪə/ /eə/',
    words: ['bear', 'pear', 'wear', 'dear', 'hear', 'near', 'clear', 'year', 'fear'],
    example: 'My dear bear, do you hear?'
  }
};

// 单元对应的语音组合
const UNIT_PHONICS = { 1: 'ar', 2: 'er', 3: 'or', 4: ['ir', 'ur'], 5: 'air', 6: 'ear' };

/**
 * Fisher-Yates 洗牌算法
 */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 从数组中随机取 n 个不重复元素
 */
function pickRandom(arr, n) {
  return shuffle(arr).slice(0, n);
}

/**
 * 获取指定单元的单词（含数字词汇）
 */
function getUnitVocab(unit) {
  let words = VOCAB.filter(v => v.u === unit);
  if (unit === 3) {
    words = [...words, ...pickRandom(NUMBERS, 8)];
  }
  return words;
}

/**
 * 获取干扰选项
 */
function getDistractors(correct, pool, keyFn, count = 3) {
  const candidates = pool.filter(item => keyFn(item) !== keyFn(correct));
  return pickRandom(candidates, Math.min(count, candidates.length));
}

module.exports = {
  UNITS,
  VOCAB,
  NUMBERS,
  SENTENCES,
  PHONICS,
  UNIT_PHONICS,
  shuffle,
  pickRandom,
  getUnitVocab,
  getDistractors
};
