/**
 * NBA DFS Lineup Optimizer - 前端逻辑
 */

class DFSOptimizerApp {
    constructor() {
        this.players = [];
        this.optimizedLineup = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.updateSalaryCap();
    }

    bindEvents() {
        // 文件上传
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');

        uploadArea.addEventListener('click', () => fileInput.click());
        uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        uploadArea.addEventListener('drop', (e) => this.handleDrop(e));
        fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

        // 平台选择
        document.getElementById('platformSelect').addEventListener('change', (e) => {
            this.updateSalaryCap();
        });

        // 筛选和排序
        document.getElementById('positionFilter').addEventListener('change', () => this.renderPlayersTable());
        document.getElementById('sortBy').addEventListener('change', () => this.renderPlayersTable());

        // 优化按钮
        document.getElementById('optimizeBtn').addEventListener('click', () => this.optimizeLineup());

        // 导出按钮
        document.getElementById('exportCsvBtn').addEventListener('click', () => this.exportLineup('csv'));
        document.getElementById('exportJsonBtn').addEventListener('click', () => this.exportLineup('json'));

        // 重新开始按钮
        document.getElementById('restartBtn').addEventListener('click', () => this.resetApp());

        // 示例数据按钮
        document.getElementById('loadDemoBtn').addEventListener('click', () => this.loadDemoData());
    }

    updateSalaryCap() {
        const platform = document.getElementById('platformSelect').value;
        const salaryCap = platform === 'draftkings' ? 50000 : 60000;
        document.getElementById('salaryCap').value = salaryCap;
    }

    handleDragOver(e) {
        e.preventDefault();
        e.currentTarget.classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.processFile(files[0]);
        }
    }

    handleFileSelect(e) {
        const files = e.target.files;
        if (files.length > 0) {
            this.processFile(files[0]);
        }
    }

    processFile(file) {
        if (!file.name.endsWith('.csv')) {
            alert('请选择 CSV 文件');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                this.parseCSV(e.target.result);
                this.afterDataLoaded();
            } catch (error) {
                alert('解析 CSV 文件失败: ' + error.message);
            }
        };
        reader.readAsText(file);
    }

    parseCSV(csvText) {
        const lines = csvText.trim().split('\n');
        if (lines.length < 2) {
            throw new Error('CSV 文件至少需要表头和一行数据');
        }

        const headers = this.parseCSVLine(lines[0]);
        this.players = [];

        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            const values = this.parseCSVLine(lines[i]);
            const player = {};
            headers.forEach((header, index) => {
                player[header.trim()] = values[index] || '';
            });
            player.id = `player-${i}`;
            this.players.push(player);
        }

        if (this.players.length === 0) {
            throw new Error('没有找到有效的球员数据');
        }
    }

    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        result.push(current.trim());
        return result;
    }

    afterDataLoaded() {
        // 显示步骤 2 和 3
        document.getElementById('step2').style.display = 'block';
        document.getElementById('step3').style.display = 'block';
        document.getElementById('step4').style.display = 'block';

        // 渲染数据
        this.renderStatsSummary();
        this.renderPlayersTable();
    }

    renderStatsSummary() {
        const totalPlayers = this.players.length;
        const totalSalary = this.players.reduce((sum, p) => sum + (parseInt(p.Salary) || 0), 0);
        const avgSalary = Math.round(totalSalary / totalPlayers);
        const maxPoints = Math.max(...this.players.map(p => parseFloat(p.ProjectedPoints) || 0));

        const summaryHtml = `
            <div class="stat-card">
                <div class="stat-value">${totalPlayers}</div>
                <div class="stat-label">球员总数</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">$${avgSalary.toLocaleString()}</div>
                <div class="stat-label">平均薪资</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${maxPoints.toFixed(1)}</div>
                <div class="stat-label">最高得分</div>
            </div>
        `;

        document.getElementById('statsSummary').innerHTML = summaryHtml;
    }

    renderPlayersTable() {
        let players = [...this.players];

        // 筛选
        const positionFilter = document.getElementById('positionFilter').value;
        if (positionFilter) {
            players = players.filter(p => 
                (p.Position || p.position || '').toUpperCase().includes(positionFilter)
            );
        }

        // 排序
        const sortBy = document.getElementById('sortBy').value;
        players.sort((a, b) => {
            switch (sortBy) {
                case 'points':
                    return (parseFloat(b.ProjectedPoints) || 0) - (parseFloat(a.ProjectedPoints) || 0);
                case 'salary':
                    return (parseInt(b.Salary) || 0) - (parseInt(a.Salary) || 0);
                case 'name':
                    return (a.Name || '').localeCompare(b.Name || '');
                default:
                    return 0;
            }
        });

        const tbody = document.getElementById('playersTableBody');
        tbody.innerHTML = players.map(p => `
            <tr>
                <td>${this.escapeHtml(p.Name || p.name || '')}</td>
                <td>${this.escapeHtml(p.Position || p.position || '')}</td>
                <td>$${this.formatNumber(p.Salary || p.salary || 0)}</td>
                <td>${this.formatNumber(p.ProjectedPoints || p.points || 0, 1)}</td>
                <td>${this.escapeHtml(p.Team || p.team || '')}</td>
                <td>${this.escapeHtml(p.Opponent || p.opponent || '')}</td>
            </tr>
        `).join('');
    }

    async optimizeLineup() {
        const btn = document.getElementById('optimizeBtn');
        const loading = document.getElementById('loading');

        btn.style.display = 'none';
        loading.style.display = 'block';

        try {
            const settings = {
                platform: document.getElementById('platformSelect').value,
                salaryCap: parseInt(document.getElementById('salaryCap').value)
            };

            const response = await fetch('/api/optimize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ players: this.players, settings })
            });

            const result = await response.json();

            if (!result.success) {
                throw new Error(result.error || '优化失败');
            }

            this.optimizedLineup = result;
            this.showResult(result);
        } catch (error) {
            alert('优化出错: ' + error.message);
        } finally {
            btn.style.display = 'inline-block';
            loading.style.display = 'none';
        }
    }

    showResult(result) {
        document.getElementById('resultSection').style.display = 'block';

        const summaryHtml = `
            <div class="summary-card">
                <div class="summary-value">${result.totalPoints.toFixed(1)}</div>
                <div class="summary-label">总预计得分</div>
            </div>
            <div class="summary-card">
                <div class="summary-value">$${result.totalSalary.toLocaleString()}</div>
                <div class="summary-label">总薪资</div>
            </div>
            <div class="summary-card">
                <div class="summary-value">$${result.remainingSalary.toLocaleString()}</div>
                <div class="summary-label">剩余薪资</div>
            </div>
        `;

        document.getElementById('resultSummary').innerHTML = summaryHtml;

        const tbody = document.getElementById('lineupTableBody');
        tbody.innerHTML = result.lineup.map(p => `
            <tr>
                <td><strong>${p.lineupPosition}</strong></td>
                <td>${this.escapeHtml(p.name || '')}</td>
                <td>${this.escapeHtml(p.position || '')}</td>
                <td>$${p.salary.toLocaleString()}</td>
                <td>${p.projectedPoints.toFixed(1)}</td>
                <td>${this.escapeHtml(p.team || '')}</td>
            </tr>
        `).join('');

        // 滚动到结果
        document.getElementById('resultSection').scrollIntoView({ behavior: 'smooth' });
    }

    exportLineup(format) {
        if (!this.optimizedLineup) return;

        const lineup = this.optimizedLineup.lineup;
        let content, filename, mimeType;

        if (format === 'csv') {
            const headers = ['Position', 'Name', 'PlayerPosition', 'Salary', 'ProjectedPoints', 'Team'];
            const rows = lineup.map(p => [
                p.lineupPosition,
                p.name,
                p.position,
                p.salary,
                p.projectedPoints,
                p.team
            ]);
            content = [headers, ...rows].map(row => row.join(',')).join('\n');
            filename = 'lineup.csv';
            mimeType = 'text/csv';
        } else {
            content = JSON.stringify(lineup, null, 2);
            filename = 'lineup.json';
            mimeType = 'application/json';
        }

        this.downloadFile(content, filename, mimeType);
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    resetApp() {
        this.players = [];
        this.optimizedLineup = null;
        
        document.getElementById('step2').style.display = 'none';
        document.getElementById('step3').style.display = 'none';
        document.getElementById('step4').style.display = 'none';
        document.getElementById('resultSection').style.display = 'none';
        
        document.getElementById('fileInput').value = '';
    }

    loadDemoData() {
        this.players = this.generateDemoData();
        this.afterDataLoaded();
    }

    generateDemoData() {
        const teams = ['GSW', 'LAL', 'BOS', 'MIA', 'DAL', 'PHO', 'DEN', 'MEM'];
        const positions = ['PG', 'SG', 'SF', 'PF', 'C'];
        const players = [];

        const starPlayers = [
            { name: 'Stephen Curry', position: 'PG', salary: 8500, points: 52.3, team: 'GSW' },
            { name: 'Luka Doncic', position: 'PG', salary: 10000, points: 58.7, team: 'DAL' },
            { name: 'LeBron James', position: 'SF', salary: 9200, points: 54.1, team: 'LAL' },
            { name: 'Nikola Jokic', position: 'C', salary: 9800, points: 56.8, team: 'DEN' },
            { name: 'Joel Embiid', position: 'C', salary: 9500, points: 55.2, team: 'PHI' },
            { name: 'Kevin Durant', position: 'SF', salary: 8800, points: 51.5, team: 'PHO' },
            { name: 'Giannis Antetokounmpo', position: 'PF', salary: 9400, points: 54.8, team: 'MIL' },
            { name: 'Jayson Tatum', position: 'SF', salary: 8600, points: 50.3, team: 'BOS' },
        ];

        starPlayers.forEach((p, i) => {
            players.push({
                id: `player-${i}`,
                Name: p.name,
                Position: p.position,
                Salary: p.salary,
                ProjectedPoints: p.points,
                Team: p.team,
                Opponent: teams[Math.floor(Math.random() * teams.length)]
            });
        });

        for (let i = starPlayers.length; i < 100; i++) {
            const position = positions[Math.floor(Math.random() * positions.length)];
            const baseSalary = 3000 + Math.floor(Math.random() * 5000);
            const basePoints = 20 + Math.random() * 25;

            players.push({
                id: `player-${i}`,
                Name: `Player ${i + 1}`,
                Position: position,
                Salary: baseSalary,
                ProjectedPoints: basePoints.toFixed(1),
                Team: teams[Math.floor(Math.random() * teams.length)],
                Opponent: teams[Math.floor(Math.random() * teams.length)]
            });
        }

        return players;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatNumber(num, decimals = 0) {
        const n = parseFloat(num) || 0;
        return n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new DFSOptimizerApp();
});
