/**
 * 个人运动打卡主页 - 交互脚本
 * 功能：打卡记录、进度统计、数据持久化
 */

// 数据存储键名
const STORAGE_KEYS = {
    checkins: 'fitness_checkins',
    weight: 'fitness_weight',
    lastVisit: 'fitness_last_visit'
};

// 初始化应用
document.addEventListener('DOMContentLoaded', function() {
    initCheckins();
    updateStats();
    checkNewWeek();
});

/**
 * 初始化打卡状态
 */
function initCheckins() {
    const checkins = getCheckins();
    const today = getTodayKey();
    
    // 检查今天是否已打卡
    const buttons = document.querySelectorAll('.checkin-btn');
    buttons.forEach((btn, index) => {
        const dayCard = btn.closest('.day-card');
        const dayId = dayCard.getAttribute('data-day');
        
        if (checkins[today] && checkins[today].includes(dayId)) {
            setCheckedIn(btn);
        }
    });
}

/**
 * 切换打卡状态
 */
function toggleCheckin(button) {
    // 如果已经打卡，不再重复
    if (button.classList.contains('checked-in')) {
        return;
    }
    
    // 设置打卡状态
    setCheckedIn(button);
    
    // 保存打卡记录
    saveCheckin(button);
    
    // 更新统计
    updateStats();
    
    // 显示鼓励消息
    showEncouragement();
}

/**
 * 设置按钮为已打卡状态
 */
function setCheckedIn(button) {
    button.classList.add('checked-in');
    button.textContent = '✅ 已打卡';
    button.disabled = true;
}

/**
 * 保存打卡记录
 */
function saveCheckin(button) {
    const dayCard = button.closest('.day-card');
    const dayId = dayCard.getAttribute('data-day');
    const today = getTodayKey();
    
    let checkins = getCheckins();
    
    if (!checkins[today]) {
        checkins[today] = [];
    }
    
    if (!checkins[today].includes(dayId)) {
        checkins[today].push(dayId);
    }
    
    localStorage.setItem(STORAGE_KEYS.checkins, JSON.stringify(checkins));
}

/**
 * 获取打卡记录
 */
function getCheckins() {
    const data = localStorage.getItem(STORAGE_KEYS.checkins);
    return data ? JSON.parse(data) : {};
}

/**
 * 获取今天的日期键（格式：YYYY-MM-DD）
 */
function getTodayKey() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * 获取今天是周几（0-6，0 代表周日）
 */
function getCurrentDayOfWeek() {
    return new Date().getDay();
}

/**
 * 更新统计数据
 */
function updateStats() {
    const checkins = getCheckins();
    const today = getTodayKey();
    const currentDay = getCurrentDayOfWeek();
    
    // 计算本周打卡次数
    const weekCheckins = calculateWeekCheckins(checkins);
    const completionRate = Math.round((weekCheckins / 7) * 100);
    
    // 计算连续打卡天数
    const streak = calculateStreak(checkins);
    
    // 更新显示
    document.getElementById('week-checkins').textContent = `${weekCheckins}/7`;
    document.getElementById('current-streak').textContent = `${streak}天`;
    document.getElementById('completion-rate').textContent = `${completionRate}%`;
    document.getElementById('week-completion').textContent = `${completionRate}%`;
    
    // 更新进度条
    const progressBar = document.getElementById('week-progress');
    const progressPercent = document.getElementById('progress-percent');
    progressBar.style.width = `${completionRate}%`;
    progressPercent.textContent = completionRate;
    
    // 更新打卡历史
    updateCheckinHistory(checkins);
}

/**
 * 计算本周打卡次数
 */
function calculateWeekCheckins(checkins) {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay()); // 从周日开始
    
    let count = 0;
    for (let i = 0; i < 7; i++) {
        const date = new Date(startOfWeek);
        date.setDate(startOfWeek.getDate() + i);
        const dateKey = formatDateKey(date);
        
        if (checkins[dateKey]) {
            count += checkins[dateKey].length;
        }
    }
    
    return count;
}

/**
 * 计算连续打卡天数
 */
function calculateStreak(checkins) {
    let streak = 0;
    const today = new Date();
    
    for (let i = 0; i < 365; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);
        const dateKey = formatDateKey(date);
        
        if (checkins[dateKey] && checkins[dateKey].length > 0) {
            streak++;
        } else if (i > 0) {
            // 不是今天，但没打卡，中断
            break;
        }
    }
    
    return streak;
}

/**
 * 格式化日期键
 */
function formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * 更新打卡历史显示
 */
function updateCheckinHistory(checkins) {
    const historyContainer = document.getElementById('checkin-history');
    const dates = Object.keys(checkins).sort().reverse().slice(0, 10);
    
    if (dates.length === 0) {
        historyContainer.innerHTML = '<p class="empty-state">暂无打卡记录，开始你的第一次打卡吧！</p>';
        return;
    }
    
    let html = '';
    dates.forEach(date => {
        const count = checkins[date].length;
        const dateObj = new Date(date);
        const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][dateObj.getDay()];
        const monthDay = `${dateObj.getMonth() + 1}月${dateObj.getDate()}日`;
        
        html += `
            <div class="history-item">
                <span class="history-date">${monthDay} ${weekday}</span>
                <span class="history-count">打卡 ${count} 项</span>
            </div>
        `;
    });
    
    historyContainer.innerHTML = html;
}

/**
 * 检查是否新的一周，重置进度显示
 */
function checkNewWeek() {
    const lastVisit = localStorage.getItem(STORAGE_KEYS.lastVisit);
    const today = new Date();
    const todayKey = formatDateKey(today);
    
    if (lastVisit) {
        const lastDate = new Date(lastVisit);
        const lastDay = lastDate.getDay();
        const currentDay = today.getDay();
        
        // 如果跨越了周日到周一
        if (lastDay === 0 && currentDay === 1) {
            // 新的一周开始，可以选择不重置打卡数据
            // 这里只是提示
            console.log('新的一周开始了，继续加油！');
        }
    }
    
    localStorage.setItem(STORAGE_KEYS.lastVisit, todayKey);
}

/**
 * 显示鼓励消息
 */
function showEncouragement() {
    const encouragements = [
        '💪 太棒了！坚持就是胜利！',
        '🎯 又完成了一次打卡，离目标更近一步！',
        '⭐ 优秀的你，继续保持！',
        '🔥 自律给你自由，加油！',
        '✨ 每一滴汗水都不会白流！'
    ];
    
    const randomMsg = encouragements[Math.floor(Math.random() * encouragements.length)];
    
    // 创建临时提示
    const toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.textContent = randomMsg;
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
        color: white;
        padding: 1rem 2rem;
        border-radius: 0.5rem;
        box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        z-index: 9999;
        animation: slideUp 0.3s ease;
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

// 添加动画样式
const style = document.createElement('style');
style.textContent = `
    @keyframes slideUp {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(20px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
    
    .history-item {
        display: flex;
        justify-content: space-between;
        padding: 0.75rem;
        border-bottom: 1px solid #e5e7eb;
    }
    
    .history-item:last-child {
        border-bottom: none;
    }
    
    .history-date {
        color: #1f2937;
        font-weight: 500;
    }
    
    .history-count {
        color: #6b7280;
        font-size: 0.875rem;
    }
`;
document.head.appendChild(style);
