// 全局状态
let currentUser = null; // 'guanyiyi' 或 'guest'
let currentBook = null;
let currentUnit = null;
let currentWords = []; // 当前单元的单词列表
let currentWordIndex = 0; // 当前单词索引
let wordViewTimer = null; // 单词查看计时器
let currentGradeIndex = 0; // 当前显示的年级索引

// 加载配置文件
let englishData = {};

// 年级颜色配置
const gradeColors = [
    { bg: 'linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%)', name: '一年级' },  // 红色
    { bg: 'linear-gradient(135deg, #FF9F43 0%, #FFB830 100%)', name: '二年级' },  // 橙色
    { bg: 'linear-gradient(135deg, #FDCB6E 0%, #F7D794 100%)', name: '三年级' },  // 黄色
    { bg: 'linear-gradient(135deg, #00D2D3 0%, #54A0FF 100%)', name: '四年级' },  // 绿色
    { bg: 'linear-gradient(135deg, #54A0FF 0%, #5F27CD 100%)', name: '五年级' },  // 蓝色
    { bg: 'linear-gradient(135deg, #5F27CD 0%, #9980FA 100%)', name: '六年级' }   // 紫色
];

// 书册图标配置
const bookIcons = ['📖', '📚', '📘', '📙', '📓', '📕', '📗', '📔', '📒', '📓', '📔', '📕'];
const cuteEmojis = ['🌸', '🌺', '🎨', '🎭', '🚀', '🎈', '🎪', '🎸', '🎹', '🎺', '🎷', '🎤'];

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    loadEnglishData();
});

// 加载英语数据
async function loadEnglishData() {
    try {
        const response = await fetch('english-data.txt');
        const text = await response.text();
        englishData = parseEnglishData(text);
        console.log('英语数据加载成功');
    } catch (error) {
        console.error('加载数据失败:', error);
        alert('数据加载失败，请确保 english-data.txt 文件存在');
    }
}

// 解析纯文本格式的英语数据
function parseEnglishData(text) {
    const data = {};
    const lines = text.split('\n').map(line => line.trim()).filter(line => line);

    let currentBook = null;
    let currentUnit = null;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // 跳过空行
        if (!line) continue;

        // 检测是否为书册标题（包含"年级"和"册"）
        const isBookTitle = (line.includes('年级') && (line.includes('上册') || line.includes('下册')));

        if (isBookTitle) {
            // 生成书册ID（格式：年级_册数）
            let gradeNum = 1;
            if (line.includes('二年级')) gradeNum = 2;
            else if (line.includes('三年级')) gradeNum = 3;
            else if (line.includes('四年级')) gradeNum = 4;
            else if (line.includes('五年级')) gradeNum = 5;
            else if (line.includes('六年级')) gradeNum = 6;

            let semNum = line.includes('上册') ? 1 : 2;
            const bookId = `${gradeNum}_${semNum}`;

            data[bookId] = {
                units: []
            };
            currentBook = bookId;
            currentUnit = null;
            continue;
        }

        // 检测是否为单元标题（包含"Unit"）
        const isUnitTitle = line.startsWith('Unit');

        if (isUnitTitle && currentBook) {
            const unitId = `unit${data[currentBook].units.length + 1}`;
            currentUnit = {
                id: unitId,
                title: line,
                words: []
            };
            data[currentBook].units.push(currentUnit);
            continue;
        }

        // 解析单词（包含"|"）
        if (line.includes('|') && currentUnit) {
            const parts = line.split('|');
            if (parts.length >= 2) {
                const english = parts[0].trim();
                const meaning = parts[1].trim();
                if (english && meaning) {
                    currentUnit.words.push({ english, meaning });
                }
            }
        }
    }

    return data;
}

// 用户选择
function selectUser(user) {
    currentUser = user;
    if (user === 'guanyiyi') {
        console.log('选择了关衣衣模式');
    } else {
        console.log('选择了游客模式');
    }
    showPage('books-page');
    renderBooks();
}

// 返回首页
function goHome() {
    currentUser = null;
    currentBook = null;
    currentUnit = null;
    showPage('home-page');
}

// 返回书册页
function goBackToBooks() {
    currentBook = null;
    currentUnit = null;
    showPage('books-page');
    renderBooks();
}

// 返回单元页
function goBackToUnits() {
    currentUnit = null;
    showPage('units-page');
}

// 显示页面
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
}

// 渲染书册列表
function renderBooks() {
    const container = document.getElementById('books-container');
    const userInfo = document.getElementById('current-user');

    // 显示用户信息
    if (currentUser === 'guanyiyi') {
        userInfo.textContent = '👧';
    } else {
        userInfo.textContent = '👤';
    }

    // 生成书册数据
    const books = generateBooks();
    const learningProgress = loadLearningProgress();

    // 按年级分组
    const gradeGroups = {};
    books.forEach(book => {
        if (!gradeGroups[book.grade]) {
            gradeGroups[book.grade] = [];
        }
        gradeGroups[book.grade].push(book);
    });

    // 生成所有年级的HTML
    const gradeSlidesHTML = [];
    Object.keys(gradeGroups).forEach((grade, index) => {
        const colorConfig = gradeColors[index] || gradeColors[0];

        let booksHTML = '';
        gradeGroups[grade].forEach((book, bookIndex) => {
            // 计算书册的总查看次数
            const bookProgress = learningProgress[book.id];
            let totalViews = 0;

            if (bookProgress && typeof bookProgress === 'object') {
                // 遍历所有单元的所有单词查看次数
                Object.values(bookProgress).forEach(unit => {
                    if (unit && typeof unit === 'object') {
                        Object.values(unit).forEach(wordViews => {
                            totalViews += wordViews || 0;
                        });
                    }
                });
            }

            // 为每本书分配不同的图标
            const icon = bookIcons[bookIndex % bookIcons.length];
            const cuteEmoji = cuteEmojis[bookIndex % cuteEmojis.length];

            booksHTML += `
                <div class="book-card" style="background: ${colorConfig.bg}" onclick="selectBook('${book.id}')">
                    <div class="book-icon">${cuteEmoji}</div>
                    <div class="book-info">
                        <div class="semester">${book.semester}</div>
                        <div class="book-title-icon">${icon}</div>
                    </div>
                    <div class="progress">查看: ${totalViews} 次</div>
                </div>
            `;
        });

        gradeSlidesHTML.push(`
            <div class="grade-slide" style="background: ${colorConfig.bg}" data-index="${index}">
                <div class="grade-title">${grade}</div>
                <div class="books-grid">
                    ${booksHTML}
                </div>
            </div>
        `);
    });

    // 生成轮播容器
    let html = `
        <div class="books-carousel">
            <button class="carousel-btn prev" onclick="prevGrade()" ${currentGradeIndex === 0 ? 'disabled' : ''}>
                <span class="btn-icon">⬅️</span>
            </button>
            <div class="carousel-container">
                <div class="carousel-track">
                    ${gradeSlidesHTML.join('')}
                </div>
            </div>
            <button class="carousel-btn next" onclick="nextGrade()" ${currentGradeIndex >= Object.keys(gradeGroups).length - 1 ? 'disabled' : ''}>
                <span class="btn-icon">➡️</span>
            </button>
        </div>
        <div class="carousel-indicators">
            ${Object.keys(gradeGroups).map((_, index) => `
                <div class="indicator ${index === currentGradeIndex ? 'active' : ''}" onclick="goToGrade(${index})"></div>
            `).join('')}
        </div>
    `;

    container.innerHTML = html;
    updateCarouselPosition();
}

// 上一个年级
function prevGrade() {
    if (currentGradeIndex > 0) {
        currentGradeIndex--;
        updateCarouselPosition();
    }
}

// 下一个年级
function nextGrade() {
    const totalGrades = gradeColors.length;
    if (currentGradeIndex < totalGrades - 1) {
        currentGradeIndex++;
        updateCarouselPosition();
    }
}

// 跳转到指定年级
function goToGrade(index) {
    currentGradeIndex = index;
    updateCarouselPosition();
}

// 更新轮播位置
function updateCarouselPosition() {
    const track = document.querySelector('.carousel-track');
    const slides = document.querySelectorAll('.grade-slide');
    const indicators = document.querySelectorAll('.indicator');
    const prevBtn = document.querySelector('.carousel-btn.prev');
    const nextBtn = document.querySelector('.carousel-btn.next');

    if (track) {
        const slideWidth = slides[0].offsetWidth;
        track.style.transform = `translateX(-${currentGradeIndex * slideWidth}px)`;
    }

    // 更新指示器
    indicators.forEach((indicator, index) => {
        indicator.classList.toggle('active', index === currentGradeIndex);
    });

    // 更新按钮状态
    if (prevBtn) prevBtn.disabled = currentGradeIndex === 0;
    if (nextBtn) nextBtn.disabled = currentGradeIndex >= slides.length - 1;
}

// 生成书册数据
function generateBooks() {
    const books = [];
    const grades = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级'];

    grades.forEach((grade, gradeIndex) => {
        ['上册', '下册'].forEach((semester, semIndex) => {
            const bookId = `${gradeIndex + 1}_${semIndex + 1}`;
            books.push({
                id: bookId,
                grade: grade,
                semester: semester
            });
        });
    });

    return books;
}

// 选择书册
function selectBook(bookId) {
    currentBook = bookId;
    const books = generateBooks();
    const book = books.find(b => b.id === bookId);

    document.getElementById('book-title').textContent = `${book.grade} ${book.semester}`;

    renderUnits(bookId);
    showPage('units-page');
}

// 渲染单元列表
function renderUnits(bookId) {
    const container = document.getElementById('units-container');

    // 从配置文件获取单元数据
    const bookData = englishData[bookId] || generateDefaultUnits();
    const learningProgress = loadLearningProgress();
    const bookProgress = learningProgress[bookId] || {};

    let html = '';
    bookData.units.forEach((unit, index) => {
        // 计算单元的总查看次数
        const unitProgress = bookProgress[unit.id] || {};
        let totalViews = 0;

        if (typeof unitProgress === 'object') {
            Object.values(unitProgress).forEach(wordViews => {
                totalViews += wordViews || 0;
            });
        }

        const icons = ['🌟', '🎯', '🎪', '🎨', '🎭', '🎵', '🎲', '🎸'];
        const icon = icons[index % icons.length];

        html += `
            <div class="unit-card" onclick="selectUnit('${unit.id}')">
                <div class="icon">${icon}</div>
                <div class="info">
                    <div class="title">${unit.title}</div>
                    <div class="word-count">${unit.words.length} 个单词</div>
                </div>
                <div class="progress">${totalViews}</div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// 生成默认单元数据
function generateDefaultUnits() {
    const units = [];
    for (let i = 1; i <= 6; i++) {
        units.push({
            id: `unit${i}`,
            title: `Unit ${i}`,
            words: []
        });
    }
    return { units };
}

// 选择单元
function selectUnit(unitId) {
    currentUnit = unitId;

    const bookData = englishData[currentBook] || generateDefaultUnits();
    const unit = bookData.units.find(u => u.id === unitId);

    document.getElementById('unit-title').textContent = unit.title;

    // 初始化单词列表
    currentWords = unit.words;
    currentWordIndex = 0;

    renderCurrentWord();
    showPage('words-page');
}

// 渲染当前单词
function renderCurrentWord() {
    const container = document.getElementById('words-container');

    if (currentWords.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #999;">
                <div style="font-size: 3rem; margin-bottom: 20px;">📝</div>
                <p>该单元暂无单词数据</p>
                <p style="font-size: 0.9rem; margin-top: 10px;">请在 english-data.json 文件中配置单词数据</p>
            </div>
        `;
        document.getElementById('progress-info').innerHTML = '';
        return;
    }

    const word = currentWords[currentWordIndex];
    const progressText = `${currentWordIndex + 1} / ${currentWords.length}`;

    let html = `
        <div class="word-card-single">
            <div class="progress-badge">${progressText}</div>
            <div class="word">
                <span class="english">${word.english}</span>
                <button class="play-btn" onclick="playAudio('${word.english}')">🔊</button>
            </div>
            <div class="meaning">${word.meaning}</div>
        </div>
        <div class="navigation-buttons">
            <button class="nav-btn prev-btn" onclick="previousWord()" ${currentWordIndex === 0 ? 'disabled' : ''}>
                <span class="btn-text">上一个</span>
            </button>
            <button class="nav-btn next-btn" onclick="nextWord()">
                <span class="btn-text">${currentWordIndex === currentWords.length - 1 ? '完成' : '下一个'}</span>
            </button>
        </div>
    `;

    container.innerHTML = html;

    // 启动计时器，1秒后记录查看
    if (currentUser === 'guanyiyi' && word) {
        // 清除之前的计时器
        if (wordViewTimer) {
            clearTimeout(wordViewTimer);
        }

        // 设置新计时器，1秒后记录查看
        wordViewTimer = setTimeout(() => {
            recordWordView(word.english);
        }, 1000);
    }

    // 显示进度
    const progressPercent = Math.round(((currentWordIndex + 1) / currentWords.length) * 100);
    document.getElementById('progress-info').innerHTML = `
        <div class="text">学习进度: ${progressPercent}%</div>
    `;
}

// 上一个单词
function previousWord() {
    if (currentWordIndex > 0) {
        currentWordIndex--;
        renderCurrentWord();
    }
}

// 下一个单词
function nextWord() {
    if (currentWordIndex < currentWords.length - 1) {
        currentWordIndex++;
        renderCurrentWord();
    } else {
        // 最后一个单词，完成学习
        alert('恭喜你完成本单元的学习！');
        goBackToUnits();
    }
}



// 播放音频
function playAudio(word) {
    // 使用浏览器的 Web Speech API
    if ('speechSynthesis' in window) {
        // 先读拼写：将单词转换为逐个字母朗读
        const spelling = word.split('').join(' ');
        const spellingUtterance = new SpeechSynthesisUtterance(spelling);
        spellingUtterance.lang = 'en-US';
        spellingUtterance.rate = 0.6; // 拼写读得更慢一些

        // 再读整个单词
        const wordUtterance = new SpeechSynthesisUtterance(word);
        wordUtterance.lang = 'en-US';
        wordUtterance.rate = 0.8; // 稍微慢一点，适合孩子学习

        // 按顺序播放
        speechSynthesis.speak(spellingUtterance);
        speechSynthesis.speak(wordUtterance);
    } else {
        alert('您的浏览器不支持语音播放功能');
    }
}

// 记录单词查看
function recordWordView(word) {
    if (currentUser !== 'guanyiyi') {
        return;
    }

    const learningProgress = loadLearningProgress();

    if (!learningProgress[currentBook]) {
        learningProgress[currentBook] = {};
    }

    if (!learningProgress[currentBook][currentUnit]) {
        learningProgress[currentBook][currentUnit] = {};
    }

    // 增加单词查看次数
    const currentViews = learningProgress[currentBook][currentUnit][word] || 0;
    learningProgress[currentBook][currentUnit][word] = currentViews + 1;

    saveLearningProgress(learningProgress);
    console.log(`记录查看: ${word} - 次数: ${currentViews + 1}`);
}

// 加载学习进度
function loadLearningProgress() {
    const data = localStorage.getItem('englishLearningProgress');
    return data ? JSON.parse(data) : {};
}

// 保存学习进度
function saveLearningProgress(progress) {
    localStorage.setItem('englishLearningProgress', JSON.stringify(progress));
}

// 防止页面滑动（针对移动端）
document.addEventListener('touchmove', function(e) {
    if (e.target.closest('.words-container')) {
        return;
    }
}, { passive: false });
