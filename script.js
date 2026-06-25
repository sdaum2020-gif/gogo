// 게임 설정
const DIFFICULTIES = {
    easy: { rows: 9, cols: 9, mines: 10 },
    medium: { rows: 16, cols: 16, mines: 40 },
    hard: { rows: 16, cols: 30, mines: 99 }
};

// 게임 상태
let currentDifficulty = 'easy';
let board = [];
let revealed = [];
let flagged = [];
let mineLocations = [];
let gameOver = false;
let gameStarted = false;
let firstClick = true;
let timer = 0;
let timerInterval = null;
let flagCount = 0;

// 통계 (난이도별, 로컬 스토리지에서 가져오기)
let stats = {
    easy: { games: 0, wins: 0 },
    medium: { games: 0, wins: 0 },
    hard: { games: 0, wins: 0 }
};

// 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    resetGame();
});

// 통계 불러오기
function loadStats() {
    const saved = localStorage.getItem('minesweeperStats');
    if (saved) {
        const savedStats = JSON.parse(saved);
        // 난이도별 통계가 있으면 불러오기
        if (savedStats.easy || savedStats.medium || savedStats.hard) {
            stats = savedStats;
        } else {
            // 이전 형식의 데이터를 난이도별 형식으로 변환 (전체 통계를 easy에 할당)
            stats.easy = { games: savedStats.totalGames || 0, wins: savedStats.totalWins || 0 };
        }
    }
    updateStatsDisplay();
}

// 통계 저장
function saveStats() {
    localStorage.setItem('minesweeperStats', JSON.stringify(stats));
}

// 난이도 이름 매핑
const DIFFICULTY_NAMES = {
    easy: '초급',
    medium: '중급',
    hard: '고급'
};

// 통계 표시 업데이트 (현재 난이도 기준 + 전체 통계)
function updateStatsDisplay() {
    // 현재 난이도 통계
    const currentStats = stats[currentDifficulty];
    const games = currentStats.games;
    const wins = currentStats.wins;
    const winRate = games > 0 ? Math.round((wins / games) * 100) : 0;
    
    // 현재 난이도 이름 업데이트
    document.getElementById('currentDifficultyName').textContent = DIFFICULTY_NAMES[currentDifficulty];
    
    // 상단 통계 바 업데이트
    document.getElementById('winRate').textContent = winRate + '%';
    document.getElementById('totalGames').textContent = games;
    document.getElementById('totalWins').textContent = wins;
    
    // 전체 난이도별 통계 업데이트
    ['easy', 'medium', 'hard'].forEach(diff => {
        const s = stats[diff];
        const rate = s.games > 0 ? Math.round((s.wins / s.games) * 100) : 0;
        document.getElementById(diff + 'WinRate').textContent = rate + '%';
        document.getElementById(diff + 'Games').textContent = s.games;
        document.getElementById(diff + 'Wins').textContent = s.wins;
    });
}

// 난이도 설정
function setDifficulty(difficulty) {
    currentDifficulty = difficulty;
    
    // 버튼 활성화 상태 업데이트
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(difficulty + 'Btn').classList.add('active');
    
    // 난이도 변경 시 통계 표시 업데이트
    updateStatsDisplay();
    
    resetGame();
}

// 게임 리셋
function resetGame() {
    const config = DIFFICULTIES[currentDifficulty];
    
    // 상태 초기화
    board = Array(config.rows).fill(null).map(() => Array(config.cols).fill(0));
    revealed = Array(config.rows).fill(null).map(() => Array(config.cols).fill(false));
    flagged = Array(config.rows).fill(null).map(() => Array(config.cols).fill(false));
    mineLocations = [];
    gameOver = false;
    gameStarted = false;
    firstClick = true;
    flagCount = 0;
    
    // 타이머 초기화
    stopTimer();
    timer = 0;
    updateTimerDisplay();
    
    // UI 업데이트
    updateMineCounter();
    document.getElementById('resetBtn').textContent = '😊';
    hideGameMessage();
    
    // 보드 생성
    createBoard();
}

// 보드 생성
function createBoard() {
    const config = DIFFICULTIES[currentDifficulty];
    const gameBoard = document.getElementById('gameBoard');
    gameBoard.innerHTML = '';
    
    const boardGrid = document.createElement('div');
    boardGrid.className = 'board-grid';
    boardGrid.style.gridTemplateColumns = `repeat(${config.cols}, 35px)`;
    
    for (let row = 0; row < config.rows; row++) {
        for (let col = 0; col < config.cols; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell hidden';
            cell.dataset.row = row;
            cell.dataset.col = col;
            
            // 왼쪽 클릭
            cell.addEventListener('click', () => handleClick(row, col));
            
            // 오른쪽 클릭
            cell.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                handleRightClick(row, col);
            });
            
            // 휠 클릭 (숫자 셀에서 주변 열기)
            cell.addEventListener('auxclick', (e) => {
                if (e.button === 1) {
                    e.preventDefault();
                    handleMiddleClick(row, col);
                }
            });
            
            boardGrid.appendChild(cell);
        }
    }
    
    gameBoard.appendChild(boardGrid);
}

// 지뢰 배치 (첫 클릭 후)
function placeMines(excludeRow, excludeCol) {
    const config = DIFFICULTIES[currentDifficulty];
    let placed = 0;
    
    while (placed < config.mines) {
        const row = Math.floor(Math.random() * config.rows);
        const col = Math.floor(Math.random() * config.cols);
        
        // 첫 클릭 위치와 그 주변에는 지뢰를 배치하지 않음
        const isExcluded = Math.abs(row - excludeRow) <= 1 && Math.abs(col - excludeCol) <= 1;
        
        if (board[row][col] !== -1 && !isExcluded) {
            board[row][col] = -1;
            mineLocations.push({ row, col });
            placed++;
        }
    }
    
    // 숫자 계산
    for (let row = 0; row < config.rows; row++) {
        for (let col = 0; col < config.cols; col++) {
            if (board[row][col] === -1) continue;
            
            let minesAround = 0;
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = row + dr;
                    const nc = col + dc;
                    if (nr >= 0 && nr < config.rows && nc >= 0 && nc < config.cols) {
                        if (board[nr][nc] === -1) minesAround++;
                    }
                }
            }
            board[row][col] = minesAround;
        }
    }
}

// 셀 클릭 처리
function handleClick(row, col) {
    if (gameOver) return;
    
    // 이미 열린 숫자 셀을 클릭하면 주변 자동 열기 (치클릭/코드클릭)
    if (revealed[row][col]) {
        // 숫자 셀이 아니면 무시
        if (board[row][col] <= 0) return;
        
        const config = DIFFICULTIES[currentDifficulty];
        const cell = getCellElement(row, col);
        const number = parseInt(cell.dataset.number);
        
        // 주변 깃발 수 확인
        let flagsAround = 0;
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const nr = row + dr;
                const nc = col + dc;
                if (nr >= 0 && nr < config.rows && nc >= 0 && nc < config.cols) {
                    if (flagged[nr][nc]) flagsAround++;
                }
            }
        }
        
        // 깃발 수가 숫자와 같으면 나머지 셀 열기
        if (flagsAround === number) {
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = row + dr;
                    const nc = col + dc;
                    if (nr >= 0 && nr < config.rows && nc >= 0 && nc < config.cols) {
                        if (!revealed[nr][nc] && !flagged[nr][nc]) {
                            if (board[nr][nc] === -1) {
                                revealMines(nr, nc);
                                endGame(false);
                                return;
                            }
                            revealCell(nr, nc);
                        }
                    }
                }
            }
            checkWin();
        }
        return;
    }
    
    // 깃발이 있는 셀은 열 수 없음
    if (flagged[row][col]) return;
    
    // 첫 클릭이면 지뢰 배치
    if (firstClick) {
        firstClick = false;
        placeMines(row, col);
        startTimer();
        gameStarted = true;
    }
    
    // 지뢰 클릭
    if (board[row][col] === -1) {
        revealMines(row, col);
        endGame(false);
        return;
    }
    
    // 셀 열기
    revealCell(row, col);
    
    // 승리 확인
    checkWin();
}

// 오른쪽 클릭 (깃발)
function handleRightClick(row, col) {
    if (gameOver || revealed[row][col]) return;
    
    const config = DIFFICULTIES[currentDifficulty];
    const cell = getCellElement(row, col);
    
    if (!flagged[row][col]) {
        flagged[row][col] = true;
        flagCount++;
        cell.classList.add('flagged');
    } else {
        flagged[row][col] = false;
        flagCount--;
        cell.classList.remove('flagged');
    }
    
    updateMineCounter();
}

// 중간 클릭 (숫자 셀에서 주변 열기)
function handleMiddleClick(row, col) {
    if (gameOver || !revealed[row][col] || board[row][col] <= 0) return;
    
    const config = DIFFICULTIES[currentDifficulty];
    const cell = getCellElement(row, col);
    const number = parseInt(cell.dataset.number);
    
    // 주변 깃발 수 확인
    let flagsAround = 0;
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            const nr = row + dr;
            const nc = col + dc;
            if (nr >= 0 && nr < config.rows && nc >= 0 && nc < config.cols) {
                if (flagged[nr][nc]) flagsAround++;
            }
        }
    }
    
    // 깃발 수가 숫자와 같으면 나머지 셀 열기
    if (flagsAround === number) {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const nr = row + dr;
                const nc = col + dc;
                if (nr >= 0 && nr < config.rows && nc >= 0 && nc < config.cols) {
                    if (!revealed[nr][nc] && !flagged[nr][nc]) {
                        if (board[nr][nc] === -1) {
                            revealMines(nr, nc);
                            endGame(false);
                            return;
                        }
                        revealCell(nr, nc);
                    }
                }
            }
        }
        checkWin();
    }
}

// 셀 열기 (재귀적으로 빈 셀 주변 열기)
function revealCell(row, col) {
    const config = DIFFICULTIES[currentDifficulty];
    
    if (row < 0 || row >= config.rows || col < 0 || col >= config.cols) return;
    if (revealed[row][col] || flagged[row][col]) return;
    
    revealed[row][col] = true;
    const cell = getCellElement(row, col);
    cell.classList.remove('hidden');
    cell.classList.add('revealed');
    
    const value = board[row][col];
    
    if (value > 0) {
        cell.textContent = value;
        cell.dataset.number = value;
    } else if (value === 0) {
        // 빈 셀이면 주변도 열기
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                revealCell(row + dr, col + dc);
            }
        }
    }
}

// 지뢰 표시
function revealMines(clickedRow, clickedCol) {
    const config = DIFFICULTIES[currentDifficulty];
    
    mineLocations.forEach(({ row, col }) => {
        const cell = getCellElement(row, col);
        cell.classList.remove('hidden');
        cell.classList.add('mine-revealed');
        
        if (row === clickedRow && col === clickedCol) {
            cell.classList.add('mine-exploded');
            cell.textContent = '💥';
        } else {
            cell.textContent = '💣';
        }
    });
}

// 게임 종료
function endGame(won) {
    gameOver = true;
    stopTimer();
    
    // 현재 난이도 통계 업데이트
    stats[currentDifficulty].games++;
    if (won) {
        stats[currentDifficulty].wins++;
    }
    saveStats();
    updateStatsDisplay();
    
    const resetBtn = document.getElementById('resetBtn');
    
    if (won) {
        resetBtn.textContent = '😎';
        showGameMessage('🎉 축하합니다! 승리했습니다! 🎉', 'win');
    } else {
        resetBtn.textContent = '😵';
        showGameMessage('💥 게임 오버! 💥', 'lose');
    }
}

// 승리 확인
function checkWin() {
    const config = DIFFICULTIES[currentDifficulty];
    let revealedCount = 0;
    
    for (let row = 0; row < config.rows; row++) {
        for (let col = 0; col < config.cols; col++) {
            if (revealed[row][col]) revealedCount++;
        }
    }
    
    if (revealedCount === config.rows * config.cols - config.mines) {
        // 남은 지뢰에 깃발 꽂기
        mineLocations.forEach(({ row, col }) => {
            if (!flagged[row][col]) {
                flagged[row][col] = true;
                flagCount++;
                const cell = getCellElement(row, col);
                cell.classList.add('flagged');
            }
        });
        updateMineCounter();
        endGame(true);
    }
}

// 셀 요소 가져오기
function getCellElement(row, col) {
    const config = DIFFICULTIES[currentDifficulty];
    const index = row * config.cols + col;
    return document.querySelector('.board-grid').children[index];
}

// 지뢰 카운터 업데이트
function updateMineCounter() {
    const config = DIFFICULTIES[currentDifficulty];
    const remaining = config.mines - flagCount;
    document.getElementById('mineCount').textContent = remaining.toString().padStart(2, '0');
}

// 타이머 시작
function startTimer() {
    if (timerInterval) return;
    timerInterval = setInterval(() => {
        timer++;
        updateTimerDisplay();
    }, 1000);
}

// 타이머 정지
function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// 타이머 표시 업데이트
function updateTimerDisplay() {
    document.getElementById('timer').textContent = timer.toString().padStart(3, '0');
}

// 게임 메시지 표시
function showGameMessage(message, type) {
    const messageEl = document.getElementById('gameMessage');
    const messageTextEl = document.getElementById('gameMessageText');
    
    // 메시지 텍스트 설정
    messageTextEl.innerHTML = message + '<br><small>타이머: ' + timer.toString().padStart(3, '0') + '초</small>';
    messageEl.className = 'game-message ' + type;
    
    // 자동 숨김 제거 - 사용자가 새 게임 버튼을 클릭할 때까지 유지
}

// 게임 메시지 숨김
function hideGameMessage() {
    const messageEl = document.getElementById('gameMessage');
    messageEl.className = 'game-message hidden';
}

// 키보드 단축키
document.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
        resetGame();
    } else if (e.key === '1') {
        setDifficulty('easy');
    } else if (e.key === '2') {
        setDifficulty('medium');
    } else if (e.key === '3') {
        setDifficulty('hard');
    }
});