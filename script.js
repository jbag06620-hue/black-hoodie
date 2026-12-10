const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ===================================
// 1. 이미지 불러오기
// ===================================

function loadImage(path) {
    const img = new Image();
    img.src = path;
    return img;
}

const images = {
    usaMap: loadImage("images/usa-map.png"),
    chinaMap: loadImage("images/china-map.png"),
    indiaMap: loadImage("images/india-map.png"),
    vietnamMap: loadImage("images/vietnam-map.png"),
    koreaMap: loadImage("images/korea-map.png"),

    player: loadImage("images/character.png"),

    usaNPC: loadImage("images/npc-cowboy.png"),
    chinaNPC: loadImage("images/china-npc.png"),
    indiaNPC: loadImage("images/india-npc.png"),
    vietnamNPC: loadImage("images/vietnam-npc (1).png"),
    koreaNPC: loadImage("images/korea-npc.png"),

    cotton: loadImage("images/cotton.png"),
    chinaMaterial: loadImage("images/china-Material.png"),
    blackFabric: loadImage("images/india-black-fabric.png"),
    cutFabric: loadImage("images/vietnam-cut-fabric.png"),
    hoodie: loadImage("images/korea-hoodie.png"),
    hoodieCharacter: loadImage("images/hoodie-character.png")
};

// ===================================
// 2. 국가 설정
// ===================================

let currentCountry = "usa";

const countryOrder = [
    "usa",
    "china",
    "india",
    "vietnam",
    "korea"
];

const countryNames = {
    usa: "미국",
    china: "중국",
    india: "인도",
    vietnam: "베트남",
    korea: "한국"
};

// ===================================
// 3. 캐릭터 설정
// ===================================

const player = {
    x: 300,
    y: 310,
    width: 140,
    height: 200,
    speed: 4,
    direction: 0,
    frame: 0,
    moving: false
};

const columns = 4;
const rows = 5;

const directions = {
    ArrowDown: 0,
    ArrowLeft: 1,
    ArrowRight: 2,
    ArrowUp: 3
};

// ===================================
// 4. NPC 설정
// ===================================

const npcs = {
    usa: {
        x: 620, y: 445, width: 140, height: 200
    },
    china: {
        x: 620, y: 435, width: 130, height: 160
    },
    india: {
        x: 480, y: 435, width: 130, height: 160
    },
    vietnam: {
        x: 550, y: 435, width: 130, height: 160
    },
    korea: {
        x: 620, y: 435, width: 130, height: 160
    }
};

// ===================================
// 5. 목화 설정
// ===================================

const cotton = {
    x: 445,
    y: 310,
    size: 48,
    visible: true
};

// ===================================
// 6. 인벤토리
// ===================================

const inventory = {
    cotton: false,
    chinaMaterial: false,
    blackFabric: false,
    cutFabric: false,
    hoodie: false
};

// ===================================
// 7. 퀘스트 상태
// ===================================

const quest = {
    usa: "notStarted",
    china: "notStarted",
    india: "notStarted",
    vietnam: "notStarted",
    korea: "notStarted"
};

let dialogueMode = null;
let dialoguePage = 0;

// 퀴즈 상태
let quizActive = false;
let quizSelected = 0;
let quizFeedback = null;
let quizCountry = null;

let gameCompleted = false;

// 시작 화면 → 조작법 화면 → 실제 게임
let gameState = "title";

const keys = {};
let interactPressed = false;

// ===================================
// 8. 키보드 입력
// ===================================

document.addEventListener("keydown", (e) => {
    if (e.key.startsWith("Arrow")) {
        e.preventDefault();
    }

    const key = e.key.toLowerCase();

    if (key === "e" && !keys.e) {
        interactPressed = true;
    }

    // 퀴즈 선택
    if (quizActive) {
        if (key === "arrowdown" || key === "arrowright") {
            quizSelected = (quizSelected + 1) % 4;
        }

        if (key === "arrowup" || key === "arrowleft") {
            quizSelected = (quizSelected + 3) % 4;
        }

        if (["1", "2", "3", "4"].includes(key)) {
            quizSelected = Number(key) - 1;
        }
    }

    if (gameState === "instructions" && (key === "enter" || key === " ")) {
        gameState = "playing";
    }

    keys[key] = true;
});

document.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
});

// ===================================
// 9. 거리 계산
// ===================================

function distanceTo(x, y) {
    const playerX = player.x + player.width / 2;
    const playerY = player.y + player.height;

    return Math.hypot(playerX - x, playerY - y);
}

function nearNPC() {
    const npc = npcs[currentCountry];
    return distanceTo(npc.x, npc.y) < 110;
}

function nearCotton() {
    return distanceTo(
        cotton.x + cotton.size / 2,
        cotton.y + cotton.size
    ) < 75;
}

// ===================================
// 10. 대화 시작
// ===================================

function startDialogue(mode) {
    dialogueMode = mode;
    dialoguePage = 0;
}

// ===================================
// 11. 국가 이동
// ===================================

function goToCountry(country) {
    currentCountry = country;

    player.x = 300;
    player.y = 310;

    player.frame = 0;
    player.direction = 0;
    player.moving = false;

    dialogueMode = null;
    dialoguePage = 0;

    quizActive = false;
    quizFeedback = null;
    quizCountry = null;
}

function goToNextCountry() {
    const currentIndex = countryOrder.indexOf(currentCountry);

    if (currentIndex < countryOrder.length - 1) {
        goToCountry(countryOrder[currentIndex + 1]);
    }
}

// ===================================
// 12. 국가별 대화
// ===================================

const dialogues = {

    // 미국
    usaIntro: [
        "안녕! 나는 이곳에서 목화를 재배하는 농부란다.",
        "미국 남부는 따뜻한 기후와 넓은 농경지를 가지고 있어 목화 재배에 유리하지.",
        "목화는 면섬유가 되어 옷을 만드는 중요한 원료란다. 목화를 모아 보렴!"
    ],

    usaFinish: [
        "목화를 가져왔구나! 이제 다른 나라에서 가공해야 해.",
        "중국은 대규모 제조업과 발달한 공급망을 바탕으로 섬유 산업이 발달했단다.",
        "중국의 섬유 기술자에게 목화를 전달해 보렴!"
    ],

    // 중국
    chinaIntro: [
        "어서 와! 나는 중국에서 섬유 가공을 담당하고 있어.",
        "중국은 대규모 제조업 기반과 발달한 생산 시설, 공급망을 갖추고 있어 섬유 산업이 발달했단다.",
        "목화를 나에게 주면 실과 원단으로 가공해 줄게!"
    ],

    chinaProcess: [
        "목화를 받았어! 먼저 섬유를 분리하고 실을 만드는 방적 과정을 거칠게.",
        "실을 직조해서 옷을 만들 수 있는 원단까지 완성했어!"
    ],

    // 인도
    indiaIntro: [
        "안녕! 나는 인도에서 섬유 염색을 담당하고 있어.",
        "인도의 데칸 고원에는 수분을 오래 보유하는 검은 토양이 분포해 목화 재배에 유리한 지역이 있어.",
        "인도는 오랜 면직물 생산 전통과 섬유 산업을 가지고 있단다. 원단을 주면 검은색으로 염색해 줄게!"
    ],

    indiaProcess: [
        "원단을 받았어! 이제 염색 과정을 진행할게.",
        "염색이 끝났어! 검은색 원단이 완성되었단다."
    ],

    // 베트남
    vietnamIntro: [
        "안녕! 나는 베트남에서 의류 재단을 담당하고 있어.",
        "베트남은 수출 중심의 제조업과 해외 투자를 바탕으로 의류 생산 거점으로 성장했단다.",
        "인도에서 가져온 검은색 원단을 주면 후드티 모양으로 재단해 줄게!"
    ],

    vietnamProcess: [
        "검은색 원단을 받았어! 후드티의 각 부분에 맞게 재단할게.",
        "재단이 끝났어! 이제 봉제할 수 있는 원단이 준비되었단다."
    ],

    // 한국
    koreaIntro: [
        "어서 와! 나는 한국에서 의류 제작을 담당하고 있어.",
        "한국은 의류 디자인과 기능성 소재, 섬유 기술 등을 활용해 고부가가치 의류 산업을 발전시키고 있단다.",
        "베트남에서 가져온 재단 원단을 나에게 주면 후드티를 만들어 줄게!"
    ],

    koreaProcess: [
        "재단된 원단을 받았어! 이제 각 부분을 연결해 봉제할게.",
        "완성했어! 검은색 후드티가 만들어졌단다!"
    ]
};

// ===================================
// 13. 추가 대화
// ===================================

const extraDialogues = {
    usaReminder: [
        "먼저 목화밭에서 목화를 가져와야 해!"
    ],

    cottonPickup: [
        "목화를 획득했어! 이제 농부에게 돌아가자."
    ],

    chinaReminder: [
        "먼저 미국에서 목화를 가져와야 해!"
    ],

    chinaAfter: [
        "실과 원단 가공은 모두 끝났단다!"
    ],

    indiaReminder: [
        "중국에서 만든 원단을 가져와야 해!"
    ],

    indiaAfter: [
        "검은색 원단 가공은 모두 끝났단다!"
    ],

    vietnamReminder: [
        "인도에서 염색한 검은색 원단을 가져와야 해!"
    ],

    vietnamAfter: [
        "원단 재단은 모두 끝났단다!"
    ],

    koreaReminder: [
        "베트남에서 재단된 원단을 가져와야 해!"
    ],

    koreaAfter: [
        "후드티 제작은 이미 끝났단다!"
    ],

    final: [
        "축하해! 여러 나라의 의류 생산 과정을 거쳐 검은색 후드티를 완성했어!"
    ]
};

// ===================================
// 14. 국가별 퀴즈
// ===================================

const quizzes = {

    usa: {
        question: "미국 남부에서 목화 재배가 발달한 이유는?",
        options: [
            "한랭하고 건조한 기후",
            "높은 산지와 짧은 재배 기간",
            "따뜻한 기후와 넓은 농경지",
            "연중 눈이 내리는 기후"
        ],
        answer: 2,
        explanation: "미국 남부는 따뜻한 재배 기간과 넓은 농경지를 갖추어 목화 재배에 유리했어."
    },

    china: {
        question: "중국의 섬유·의류 산업이 발달한 주요 배경은?",
        options: [
            "대규모 제조업 기반과 발달한 공급망",
            "농업만 발달하고 공업이 거의 없어서",
            "극지방 기후가 섬유 생산에 유리해서",
            "인구가 적어 대량생산이 불가능해서"
        ],
        answer: 0,
        explanation: "중국은 대규모 제조업 기반과 생산 시설, 공급망을 바탕으로 섬유 산업을 발전시켰어."
    },

    india: {
        question: "인도의 검은 토양이 목화 재배에 유리한 이유는?",
        options: [
            "수분을 오래 보유하는 성질이 있어서",
            "항상 얼어 있기 때문에",
            "염분이 매우 많기 때문에",
            "비가 전혀 내리지 않기 때문에"
        ],
        answer: 0,
        explanation: "데칸 고원의 검은 토양은 점토 함량이 높고 수분을 오래 보유하는 특징이 있어 목화 재배에 유리해."
    },

    vietnam: {
        question: "베트남이 세계 의류 생산 거점으로 성장한 배경은?",
        options: [
            "수출 중심 제조업과 해외 투자",
            "사막 관광 산업만 발달해서",
            "연중 한파가 지속되어서",
            "의류 공장이 법으로 금지되어서"
        ],
        answer: 0,
        explanation: "베트남은 수출 중심 제조업과 해외 투자를 바탕으로 의류 생산과 수출을 확대했어."
    },

    korea: {
        question: "한국 의류 산업의 경쟁력을 높이는 주요 분야는?",
        options: [
            "디자인과 기능성 소재, 섬유 기술",
            "목축업만 발전시키는 것",
            "극지방 농업",
            "수작업만 활용하는 것"
        ],
        answer: 0,
        explanation: "한국은 디자인과 기능성 소재, 기술을 활용해 의류 산업의 부가가치를 높이고 있어."
    }
};

// ===================================
// 15. 퀴즈 시작 및 처리
// ===================================

function startQuiz(country) {
    quizActive = true;
    quizCountry = country;
    quizSelected = 0;
    quizFeedback = null;

    dialogueMode = null;
    dialoguePage = 0;
}

function handleQuiz() {
    if (!interactPressed) return;

    interactPressed = false;

    const quiz = quizzes[quizCountry];

    // 정답을 맞힌 후 다음 단계
    if (quizFeedback === "correct") {

        quizActive = false;
        quizFeedback = null;

        if (quizCountry === "korea") {
            gameCompleted = true;
            startDialogue("final");
        } else {
            goToNextCountry();
        }

        return;
    }

    // 오답이면 다시 도전
    if (quizFeedback === "wrong") {
        quizFeedback = null;
        return;
    }

    // 정답 확인
    if (quizSelected === quiz.answer) {
        quizFeedback = "correct";
    } else {
        quizFeedback = "wrong";
    }
}

// ===================================
// 16. 대화 종료 후 처리
// ===================================

function finishDialogue() {
    const mode = dialogueMode;

    // 미국 첫 대화
    if (mode === "usaIntro") {
        quest.usa = "collecting";
    }

    // 미국 완료
    else if (mode === "usaFinish") {
        quest.usa = "completed";
        startQuiz("usa");
        return;
    }

    // 중국 첫 대화
    else if (mode === "chinaIntro") {
        quest.china = "waiting";
    }

    // 중국 가공
    else if (mode === "chinaProcess") {
        inventory.cotton = false;
        inventory.chinaMaterial = true;
        quest.china = "completed";
        startQuiz("china");
        return;
    }

    // 인도 첫 대화
    else if (mode === "indiaIntro") {
        quest.india = "waiting";
    }

    // 인도 가공
    else if (mode === "indiaProcess") {
        inventory.chinaMaterial = false;
        inventory.blackFabric = true;
        quest.india = "completed";
        startQuiz("india");
        return;
    }

    // 베트남 첫 대화
    else if (mode === "vietnamIntro") {
        quest.vietnam = "waiting";
    }

    // 베트남 가공
    else if (mode === "vietnamProcess") {
        inventory.blackFabric = false;
        inventory.cutFabric = true;
        quest.vietnam = "completed";
        startQuiz("vietnam");
        return;
    }

    // 한국 첫 대화
    else if (mode === "koreaIntro") {
        quest.korea = "waiting";
    }

    // 한국 가공
    else if (mode === "koreaProcess") {
        inventory.cutFabric = false;
        inventory.hoodie = true;
        quest.korea = "completed";
        startQuiz("korea");
        return;
    }

    dialogueMode = null;
    dialoguePage = 0;
}

// ===================================
// 17. 상호작용
// ===================================

function interact() {
    if (gameState !== "playing") {
        interactPressed = false;
        return;
    }

    if (!interactPressed) return;

    // 퀴즈 중
    if (quizActive) {
        handleQuiz();
        return;
    }

    // 대화 중
    if (dialogueMode !== null) {
        interactPressed = false;

        if (dialogueMode === "final") {
            dialogueMode = null;
            dialoguePage = 0;
            return;
        }

        const messages =
            dialogues[dialogueMode] ||
            extraDialogues[dialogueMode];

        if (messages && dialoguePage < messages.length - 1) {
            dialoguePage++;
        } else {
            finishDialogue();
        }

        return;
    }

    if (gameCompleted) {
        interactPressed = false;
        return;
    }

    interactPressed = false;

    // 미국
    if (currentCountry === "usa") {

        if (nearNPC()) {

            if (quest.usa === "notStarted") {
                startDialogue("usaIntro");
            }

            else if (
                quest.usa === "collecting" &&
                inventory.cotton
            ) {
                startDialogue("usaFinish");
            }

            else if (quest.usa === "collecting") {
                startDialogue("usaReminder");
            }

            return;
        }

        if (
            quest.usa === "collecting" &&
            cotton.visible &&
            nearCotton()
        ) {
            cotton.visible = false;
            inventory.cotton = true;
            startDialogue("cottonPickup");
        }

        return;
    }

    // 중국
    if (currentCountry === "china") {

        if (nearNPC()) {

            if (quest.china === "notStarted") {
                startDialogue("chinaIntro");
            }

            else if (
                quest.china === "waiting" &&
                inventory.cotton
            ) {
                startDialogue("chinaProcess");
            }

            else if (quest.china === "waiting") {
                startDialogue("chinaReminder");
            }

            else {
                startDialogue("chinaAfter");
            }

            return;
        }
    }

    // 인도
    if (currentCountry === "india") {

        if (nearNPC()) {

            if (quest.india === "notStarted") {
                startDialogue("indiaIntro");
            }

            else if (
                quest.india === "waiting" &&
                inventory.chinaMaterial
            ) {
                startDialogue("indiaProcess");
            }

            else if (quest.india === "waiting") {
                startDialogue("indiaReminder");
            }

            else {
                startDialogue("indiaAfter");
            }

            return;
        }
    }

    // 베트남
    if (currentCountry === "vietnam") {

        if (nearNPC()) {

            if (quest.vietnam === "notStarted") {
                startDialogue("vietnamIntro");
            }

            else if (
                quest.vietnam === "waiting" &&
                inventory.blackFabric
            ) {
                startDialogue("vietnamProcess");
            }

            else if (quest.vietnam === "waiting") {
                startDialogue("vietnamReminder");
            }

            else {
                startDialogue("vietnamAfter");
            }

            return;
        }
    }

    // 한국
    if (currentCountry === "korea") {

        if (nearNPC()) {

            if (quest.korea === "notStarted") {
                startDialogue("koreaIntro");
            }

            else if (
                quest.korea === "waiting" &&
                inventory.cutFabric
            ) {
                startDialogue("koreaProcess");
            }

            else if (quest.korea === "waiting") {
                startDialogue("koreaReminder");
            }

            else {
                startDialogue("koreaAfter");
            }

            return;
        }
    }
}

// ===================================
// 18. 캐릭터 이동
// ===================================

function update() {

    if (gameState !== "playing") {
        player.moving = false;
        return;
    }

    if (
        dialogueMode !== null ||
        quizActive ||
        gameCompleted
    ) {
        player.moving = false;
        return;
    }

    let moving = false;

    if (keys["arrowup"] || keys["w"]) {
        player.y -= player.speed;
        player.direction = directions.ArrowUp;
        moving = true;
    }

    if (keys["arrowdown"] || keys["s"]) {
        player.y += player.speed;
        player.direction = directions.ArrowDown;
        moving = true;
    }

    if (keys["arrowleft"] || keys["a"]) {
        player.x -= player.speed;
        player.direction = directions.ArrowLeft;
        moving = true;
    }

    if (keys["arrowright"] || keys["d"]) {
        player.x += player.speed;
        player.direction = directions.ArrowRight;
        moving = true;
    }

    player.x = Math.max(
        0,
        Math.min(canvas.width - player.width, player.x)
    );

    player.y = Math.max(
        0,
        Math.min(canvas.height - player.height, player.y)
    );

    player.moving = moving;

    if (moving) {
        player.frame += 0.15;

        if (player.frame >= columns) {
            player.frame = 0;
        }
    } else {
        player.frame = 0;
    }
}

// ===================================
// 19. NPC 그리기
// ===================================

function drawNPC() {
    const npc = npcs[currentCountry];

    const npcImages = {
        usa: images.usaNPC,
        china: images.chinaNPC,
        india: images.indiaNPC,
        vietnam: images.vietnamNPC,
        korea: images.koreaNPC
    };

    const img = npcImages[currentCountry];

    if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(
            img,
            npc.x - npc.width / 2,
            npc.y - npc.height,
            npc.width,
            npc.height
        );
    }
}

// ===================================
// 20. 목화 그리기
// ===================================

function drawCotton() {
    if (!cotton.visible || currentCountry !== "usa") return;

    if (images.cotton.complete && images.cotton.naturalWidth > 0) {
        ctx.drawImage(
            images.cotton,
            cotton.x,
            cotton.y,
            cotton.size,
            cotton.size
        );
    }
}

// ===================================
// 21. 캐릭터 그리기
// ===================================

function drawPlayer() {
    const img = images.player;

    if (!img.complete || img.naturalWidth === 0) return;

    const frameWidth = img.naturalWidth / columns;
    const frameHeight = img.naturalHeight / rows;

    let frameColumn = 0;

    // 기존 오른쪽 이동 방향 보정 유지
    if (player.direction === 2) {
        frameColumn = player.moving
            ? (Math.floor(player.frame) % 3) + 1
            : 1;
    } else if (player.moving) {
        frameColumn = Math.floor(player.frame);
    }

    ctx.drawImage(
        img,
        frameColumn * frameWidth,
        player.direction * frameHeight,
        frameWidth,
        frameHeight,
        player.x,
        player.y,
        player.width,
        player.height
    );
}

// ===================================
// 22. 맵 그리기
// ===================================

function drawMap() {
    const mapImages = {
        usa: images.usaMap,
        china: images.chinaMap,
        india: images.indiaMap,
        vietnam: images.vietnamMap,
        korea: images.koreaMap
    };

    const img = mapImages[currentCountry];

    if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(
            img,
            0,
            0,
            canvas.width,
            canvas.height
        );
    } else {
        ctx.fillStyle = "#79ae62";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
}

// ===================================
// 23. 인벤토리
// ===================================

function drawInventory() {
    const items = [
        { key: "cotton", image: images.cotton },
        { key: "chinaMaterial", image: images.chinaMaterial },
        { key: "blackFabric", image: images.blackFabric },
        { key: "cutFabric", image: images.cutFabric },
        { key: "hoodie", image: images.hoodie }
    ];

    const slotSize = 44;
    const gap = 5;
    const totalWidth = slotSize * 5 + gap * 4;

    const startX = canvas.width - totalWidth - 20;
    const startY = 25;

    for (let i = 0; i < 5; i++) {
        const x = startX + i * (slotSize + gap);
        const y = startY;

        ctx.fillStyle = "rgba(35,35,35,0.8)";
        ctx.fillRect(x, y, slotSize, slotSize);

        ctx.strokeStyle = "#bcbcbc";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, slotSize, slotSize);

        const item = items[i];

        if (
            inventory[item.key] &&
            item.image.complete &&
            item.image.naturalWidth > 0
        ) {
            ctx.drawImage(
                item.image,
                x + 4,
                y + 4,
                36,
                36
            );
        }
    }
}

// ===================================
// 24. 대화 문장 가져오기
// ===================================

function getDialogueText() {
    if (dialogues[dialogueMode]) {
        return dialogues[dialogueMode][dialoguePage] || "";
    }

    if (extraDialogues[dialogueMode]) {
        return extraDialogues[dialogueMode][dialoguePage] || "";
    }

    return "";
}

// ===================================
// 25. 대화창 그리기
// ===================================

function drawDialogue() {
    if (dialogueMode === null) return;

    const boxX = 90;
    const boxY = canvas.height - 125;
    const boxWidth = canvas.width - 180;
    const boxHeight = 100;

    ctx.fillStyle = "rgba(20,24,28,0.95)";
    ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);

    const speakers = {
        usaIntro: "농부",
        usaFinish: "농부",
        chinaIntro: "중국 기술자",
        chinaProcess: "중국 기술자",
        indiaIntro: "인도 기술자",
        indiaProcess: "인도 기술자",
        vietnamIntro: "베트남 기술자",
        vietnamProcess: "베트남 기술자",
        koreaIntro: "한국 기술자",
        koreaProcess: "한국 기술자"
    };

    ctx.textAlign = "left";
    ctx.fillStyle = "#f4d28a";
    ctx.font = "bold 15px Arial";

    ctx.fillText(
        speakers[dialogueMode] || "안내",
        boxX + 20,
        boxY + 25
    );

    ctx.fillStyle = "white";
    ctx.font = "17px Arial";

    ctx.fillText(
        getDialogueText(),
        boxX + 20,
        boxY + 55,
        boxWidth - 40
    );

    ctx.fillStyle = "#cccccc";
    ctx.font = "13px Arial";

    ctx.fillText(
        "E 키를 눌러 계속하기",
        boxX + 20,
        boxY + 83
    );
}

// ===================================
// 26. 상호작용 안내
// ===================================

function drawPrompt(x, y, message) {
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "center";

    const width = Math.max(
        150,
        ctx.measureText(message).width + 24
    );

    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(
        x - width / 2,
        y - 35,
        width,
        28
    );

    ctx.fillStyle = "white";
    ctx.fillText(message, x, y - 16);
}

function drawPrompts() {
    if (dialogueMode !== null || quizActive || gameCompleted) return;

    const npc = npcs[currentCountry];

    if (nearNPC()) {
        let message = "E  대화하기";

        if (
            currentCountry === "china" &&
            quest.china === "waiting" &&
            inventory.cotton
        ) {
            message = "E  아이템 건네주기";
        }

        else if (
            currentCountry === "india" &&
            quest.india === "waiting" &&
            inventory.chinaMaterial
        ) {
            message = "E  아이템 건네주기";
        }

        else if (
            currentCountry === "vietnam" &&
            quest.vietnam === "waiting" &&
            inventory.blackFabric
        ) {
            message = "E  아이템 건네주기";
        }

        else if (
            currentCountry === "korea" &&
            quest.korea === "waiting" &&
            inventory.cutFabric
        ) {
            message = "E  아이템 건네주기";
        }

        drawPrompt(
            npc.x,
            npc.y - npc.height - 5,
            message
        );
    }

    else if (
        currentCountry === "usa" &&
        quest.usa === "collecting" &&
        cotton.visible &&
        nearCotton()
    ) {
        drawPrompt(
            cotton.x + cotton.size / 2,
            cotton.y - 5,
            "E  목화 수집"
        );
    }
}

// ===================================
// 27. 퀴즈 화면 그리기
// ===================================

function drawQuiz() {
    if (!quizActive) return;

    const quiz = quizzes[quizCountry];

    ctx.fillStyle = "rgba(10,15,20,0.92)";
    ctx.fillRect(90, 55, canvas.width - 180, canvas.height - 110);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(90, 55, canvas.width - 180, canvas.height - 110);

    ctx.textAlign = "center";

    ctx.fillStyle = "#f4d28a";
    ctx.font = "bold 25px Arial";
    ctx.fillText(
        countryNames[quizCountry] + " 지리 퀴즈",
        canvas.width / 2,
        100
    );

    ctx.fillStyle = "white";
    ctx.font = "bold 19px Arial";
    ctx.fillText(
        quiz.question,
        canvas.width / 2,
        145
    );

    for (let i = 0; i < 4; i++) {
        const y = 185 + i * 48;

        ctx.fillStyle =
            quizSelected === i
                ? "#527da8"
                : "rgba(255,255,255,0.12)";

        ctx.fillRect(145, y, canvas.width - 290, 38);

        ctx.strokeStyle =
            quizSelected === i
                ? "#ffffff"
                : "#777777";

        ctx.strokeRect(145, y, canvas.width - 290, 38);

        ctx.fillStyle = "white";
        ctx.font = "16px Arial";

        ctx.textAlign = "left";
        ctx.fillText(
            (i + 1) + ". " + quiz.options[i],
            165,
            y + 25
        );
    }

    ctx.textAlign = "center";

    if (quizFeedback === "wrong") {
        ctx.fillStyle = "#ff7777";
        ctx.font = "bold 17px Arial";
        ctx.fillText(
            "오답이야! 다시 생각해 보자.",
            canvas.width / 2,
            405
        );
    }

    else if (quizFeedback === "correct") {
        ctx.fillStyle = "#8ee69b";
        ctx.font = "bold 17px Arial";
        ctx.fillText(
            "정답이야! " + quiz.explanation,
            canvas.width / 2,
            395,
            canvas.width - 220
        );
    }

    else {
        ctx.fillStyle = "#cccccc";
        ctx.font = "14px Arial";
        ctx.fillText(
            "방향키 또는 숫자 1~4로 선택한 후 E키를 눌러 확인",
            canvas.width / 2,
            420
        );
    }

    if (quizFeedback === "wrong") {
        ctx.fillStyle = "#cccccc";
        ctx.font = "14px Arial";
        ctx.fillText(
            "E 키를 눌러 다시 도전하기",
            canvas.width / 2,
            440
        );
    }

    if (quizFeedback === "correct") {
        ctx.fillStyle = "#cccccc";
        ctx.font = "14px Arial";
        ctx.fillText(
            quizCountry === "korea"
                ? "E 키를 눌러 최종 결과 확인"
                : "E 키를 눌러 다음 국가로 이동",
            canvas.width / 2,
            445
        );
    }
}

// ===================================
// 28. 최종 완성 화면
// ===================================

function drawFinalScreen() {
    if (!gameCompleted || dialogueMode !== null) return;

    ctx.fillStyle = "rgba(0,0,0,0.90)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f4d28a";
    ctx.font = "bold 35px Arial";
    ctx.fillText("BLACK HOODIE COMPLETE!", canvas.width / 2, 75);

    const character = images.hoodieCharacter;

    if (character && character.complete && character.naturalWidth > 0) {
        const width = 250;
        const height = width * (character.naturalHeight / character.naturalWidth);

        ctx.drawImage(
            character,
            canvas.width / 2 - width / 2,
            95,
            width,
            height
        );
    } else {
        ctx.fillStyle = "#ffffff";
        ctx.font = "16px Arial";
        ctx.fillText(
            "hoodie-character.png 이미지를 불러오지 못했어.",
            canvas.width / 2,
            250
        );
    }

    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.fillText(
        "축하해! 나만의 검은색 후드티 완성!",
        canvas.width / 2,
        445
    );

    ctx.font = "15px Arial";
    ctx.fillStyle = "#cccccc";
    ctx.fillText(
        "미국 → 중국 → 인도 → 베트남 → 한국",
        canvas.width / 2,
        475
    );
}

// ===================================
// 시작 화면과 조작법 화면
// ===================================

function drawTitleScreen() {
    ctx.fillStyle = "#101820";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f4d28a";
    ctx.font = "bold 42px Arial";
    ctx.fillText(
        "조지리쌤 후드티 만들기!",
        canvas.width / 2,
        155
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "18px Arial";
    ctx.fillText(
        "여러 나라를 여행하며 검은색 후드티를 완성해 보자!",
        canvas.width / 2,
        205
    );

    const buttonX = canvas.width / 2 - 105;
    const buttonY = 285;
    const buttonW = 210;
    const buttonH = 65;

    ctx.fillStyle = "#527da8";
    ctx.fillRect(buttonX, buttonY, buttonW, buttonH);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(buttonX, buttonY, buttonW, buttonH);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 25px Arial";
    ctx.fillText(
        "PLAY",
        canvas.width / 2,
        buttonY + 42
    );
}

function drawInstructionsScreen() {
    ctx.fillStyle = "#101820";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f4d28a";
    ctx.font = "bold 34px Arial";
    ctx.fillText(
        "게임 방법",
        canvas.width / 2,
        85
    );

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "20px Arial";
    ctx.fillText("1. 캐릭터 이동", 170, 155);

    ctx.font = "17px Arial";
    ctx.fillText(
        "방향키 또는 W, A, S, D 키로 이동",
        195,
        185
    );

    ctx.font = "20px Arial";
    ctx.fillText("2. NPC와 상호작용", 170, 235);

    ctx.font = "17px Arial";
    ctx.fillText(
        "NPC 근처에서 E 키를 눌러 대화하거나 아이템 건네기",
        195,
        265
    );

    ctx.font = "20px Arial";
    ctx.fillText("3. 지리 퀴즈", 170, 315);

    ctx.font = "17px Arial";
    ctx.fillText(
        "숫자 1~4 또는 방향키로 답을 고른 뒤 E 키로 확인",
        195,
        345
    );

    ctx.textAlign = "center";
    ctx.fillStyle = "#9fe3a5";
    ctx.font = "bold 20px Arial";
    ctx.fillText(
        "ENTER 또는 SPACE를 눌러 게임 시작",
        canvas.width / 2,
        435
    );
}

function handleScreenClick(e) {
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (gameState === "title") {
        const bx = canvas.width / 2 - 105;
        const by = 285;

        if (
            x >= bx &&
            x <= bx + 210 &&
            y >= by &&
            y <= by + 65
        ) {
            gameState = "instructions";
        }
    } else if (gameState === "instructions") {
        gameState = "playing";
    }
}

canvas.addEventListener("click", handleScreenClick);

// ===================================
// 29. 게임 실행
// ===================================

function gameLoop() {
    if (gameState === "title") {
        drawTitleScreen();
    } else if (gameState === "instructions") {
        drawInstructionsScreen();
    } else {
        update();
        interact();

        drawMap();
        drawCotton();
        drawNPC();
        drawPlayer();
        drawInventory();
        drawPrompts();
        drawDialogue();
        drawQuiz();
        drawFinalScreen();
    }

    requestAnimationFrame(gameLoop);
}

gameLoop();