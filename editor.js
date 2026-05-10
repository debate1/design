/**
 * 曲线编辑器主逻辑
 * 处理用户交互、渲染、状态管理
 */

class CurveEditor {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // 状态
        this.controlPoints = [];
        this.history = [];
        this.historyIndex = -1;
        
        // 曲线类型
        this.curveType = 'bezier';
        this.degree = 3;
        
        // 显示选项
        this.showControlPolygon = true;
        this.showControlPoints = true;
        
        // 交互状态
        this.selectedPoint = null;
        this.isDragging = false;
        this.dragOffset = {x: 0, y: 0};
        
        // 样式
        this.colors = {
            curve: '#667eea',
            controlPolygon: '#aaa',
            controlPoint: '#ff6b6b',
            controlPointHover: '#ff4757',
            controlPointSelected: '#ffd93d',
            grid: '#e0e0e0'
        };
        
        // 初始化
        this.init();
    }

    /**
     * 初始化编辑器
     */
    init() {
        this.setupCanvas();
        this.bindEvents();
        this.saveState();
        this.render();
    }

    /**
     * 设置画布尺寸
     */
    setupCanvas() {
        const container = this.canvas.parentElement;
        const width = container.clientWidth;
        const height = Math.max(500, window.innerHeight - 300);
        
        this.canvas.width = width;
        this.canvas.height = height;
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 鼠标事件
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        this.canvas.addEventListener('dblclick', (e) => this.onDoubleClick(e));
        this.canvas.addEventListener('contextmenu', (e) => this.onContextMenu(e));

        // 控制栏事件
        document.getElementById('curveType').addEventListener('change', (e) => {
            this.curveType = e.target.value;
            this.degree = parseInt(document.getElementById('degree').value);
            this.render();
        });

        document.getElementById('degree').addEventListener('change', (e) => {
            this.degree = parseInt(e.target.value);
            this.render();
        });

        document.getElementById('btnClear').addEventListener('click', () => this.clear());
        document.getElementById('btnUndo').addEventListener('click', () => this.undo());
        
        document.getElementById('btnShowControl').addEventListener('click', () => {
            this.showControlPolygon = !this.showControlPolygon;
            this.render();
        });

        document.getElementById('btnShowPoints').addEventListener('click', () => {
            this.showControlPoints = !this.showControlPoints;
            this.render();
        });

        document.getElementById('btnExport').addEventListener('click', () => this.exportJSON());
        document.getElementById('btnImport').addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });
        document.getElementById('fileInput').addEventListener('change', (e) => this.importJSON(e));

        // 窗口大小变化
        window.addEventListener('resize', () => {
            this.setupCanvas();
            this.render();
        });
    }

    /**
     * 获取鼠标位置
     */
    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    /**
     * 查找最近的控制点
     */
    findNearestPoint(pos, threshold = 15) {
        let nearest = null;
        let minDist = threshold;

        for (let i = 0; i < this.controlPoints.length; i++) {
            const dist = MathUtils.distance(pos, this.controlPoints[i]);
            if (dist < minDist) {
                minDist = dist;
                nearest = i;
            }
        }

        return nearest;
    }

    /**
     * 鼠标按下
     */
    onMouseDown(e) {
        if (e.button !== 0) return; // 只处理左键

        const pos = this.getMousePos(e);
        const pointIndex = this.findNearestPoint(pos);

        if (pointIndex !== null) {
            // 选中并开始拖拽
            this.selectedPoint = pointIndex;
            this.isDragging = true;
            this.dragOffset = {
                x: this.controlPoints[pointIndex].x - pos.x,
                y: this.controlPoints[pointIndex].y - pos.y
            };
        } else {
            // 添加新控制点
            this.controlPoints.push({...pos});
            this.selectedPoint = this.controlPoints.length - 1;
            this.saveState();
            this.render();
        }
    }

    /**
     * 鼠标移动
     */
    onMouseMove(e) {
        const pos = this.getMousePos(e);

        if (this.isDragging && this.selectedPoint !== null) {
            // 拖拽控制点
            this.controlPoints[this.selectedPoint] = {
                x: pos.x + this.dragOffset.x,
                y: pos.y + this.dragOffset.y
            };
            this.render();
        } else {
            // 更新鼠标样式
            const pointIndex = this.findNearestPoint(pos);
            this.canvas.style.cursor = pointIndex !== null ? 'pointer' : 'crosshair';
        }
    }

    /**
     * 鼠标释放
     */
    onMouseUp(e) {
        if (this.isDragging) {
            this.isDragging = false;
            this.saveState();
        }
    }

    /**
     * 双击 - 在曲线上插入点
     */
    onDoubleClick(e) {
        const pos = this.getMousePos(e);
        
        if (this.controlPoints.length < 2) return;

        try {
            const curve = CurveFactory.create(this.curveType, this.controlPoints, {
                degree: this.degree
            });

            // 找到曲线上最近的点
            let minDist = Infinity;
            let bestT = 0;

            for (let t = 0; t <= 1; t += 0.01) {
                const point = curve.evaluate(t);
                const dist = MathUtils.distance(pos, point);
                if (dist < minDist) {
                    minDist = dist;
                    bestT = t;
                }
            }

            // 在最近的段插入新控制点
            if (minDist < 30) {
                const segment = Math.floor(bestT * (this.controlPoints.length - 1));
                const insertIndex = segment + 1;
                
                // 计算新点位置（使用曲线上的点）
                const newPoint = curve.evaluate(bestT);
                
                this.controlPoints.splice(insertIndex, 0, newPoint);
                this.saveState();
                this.render();
            }
        } catch (err) {
            console.error(err);
        }
    }

    /**
     * 右键菜单
     */
    onContextMenu(e) {
        e.preventDefault();
        
        const pos = this.getMousePos(e);
        const pointIndex = this.findNearestPoint(pos);

        if (pointIndex !== null && this.controlPoints.length > 2) {
            this.controlPoints.splice(pointIndex, 1);
            this.saveState();
            this.render();
        }
    }

    /**
     * 清空画布
     */
    clear() {
        this.controlPoints = [];
        this.selectedPoint = null;
        this.saveState();
        this.render();
    }

    /**
     * 保存状态（用于撤销）
     */
    saveState() {
        // 删除当前位置之后的历史
        this.history = this.history.slice(0, this.historyIndex + 1);
        
        // 保存当前状态
        this.history.push(JSON.stringify(this.controlPoints));
        this.historyIndex = this.history.length - 1;
        
        // 限制历史记录数量
        if (this.history.length > 50) {
            this.history.shift();
            this.historyIndex--;
        }

        this.updateInfo();
    }

    /**
     * 撤销
     */
    undo() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.controlPoints = JSON.parse(this.history[this.historyIndex]);
            this.render();
        }
    }

    /**
     * 更新信息显示
     */
    updateInfo() {
        document.getElementById('pointCount').textContent = 
            `控制点: ${this.controlPoints.length}`;
        
        if (this.controlPoints.length >= 2) {
            try {
                const curve = CurveFactory.create(this.curveType, this.controlPoints, {
                    degree: this.degree
                });
                const length = CurveFactory.length(curve);
                document.getElementById('curveInfo').textContent = 
                    `曲线长度: ${length.toFixed(2)}`;
            } catch (err) {
                document.getElementById('curveInfo').textContent = '曲线长度: -';
            }
        } else {
            document.getElementById('curveInfo').textContent = '曲线长度: 0';
        }
    }

    /**
     * 导出JSON
     */
    exportJSON() {
        const data = {
            curveType: this.curveType,
            degree: this.degree,
            controlPoints: this.controlPoints,
            showControlPolygon: this.showControlPolygon,
            showControlPoints: this.showControlPoints
        };

        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `curve_${Date.now()}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
    }

    /**
     * 导入JSON
     */
    importJSON(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                
                if (data.controlPoints) {
                    this.controlPoints = data.controlPoints;
                }
                if (data.curveType) {
                    this.curveType = data.curveType;
                    document.getElementById('curveType').value = data.curveType;
                }
                if (data.degree) {
                    this.degree = data.degree;
                    document.getElementById('degree').value = data.degree;
                }
                if (data.showControlPolygon !== undefined) {
                    this.showControlPolygon = data.showControlPolygon;
                    document.getElementById('btnShowControl').textContent = 
                        data.showControlPolygon ? '隐藏控制多边形' : '显示控制多边形';
                }
                if (data.showControlPoints !== undefined) {
                    this.showControlPoints = data.showControlPoints;
                    document.getElementById('btnShowPoints').textContent = 
                        data.showControlPoints ? '隐藏控制点' : '显示控制点';
                }

                this.saveState();
                this.render();
            } catch (err) {
                alert('文件格式错误: ' + err.message);
            }
        };
        reader.readAsText(file);
        
        // 清空input
        e.target.value = '';
    }

    /**
     * 渲染
     */
    render() {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;

        // 清空画布
        ctx.clearRect(0, 0, width, height);

        // 绘制网格
        this.drawGrid();

        if (this.controlPoints.length >= 2) {
            // 绘制曲线
            try {
                this.drawCurve();
            } catch (err) {
                console.error(err);
            }
        }

        // 绘制控制多边形
        if (this.showControlPolygon && this.controlPoints.length >= 2) {
            this.drawControlPolygon();
        }

        // 绘制控制点
        if (this.showControlPoints) {
            this.drawControlPoints();
        }

        this.updateInfo();
    }

    /**
     * 绘制网格
     */
    drawGrid() {
        const ctx = this.ctx;
        const step = 20;

        ctx.strokeStyle = this.colors.grid;
        ctx.lineWidth = 0.5;

        // 垂直线
        for (let x = 0; x <= this.canvas.width; x += step) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.canvas.height);
            ctx.stroke();
        }

        // 水平线
        for (let y = 0; y <= this.canvas.height; y += step) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.canvas.width, y);
            ctx.stroke();
        }
    }

    /**
     * 绘制曲线
     */
    drawCurve() {
        const ctx = this.ctx;
        const curve = CurveFactory.create(this.curveType, this.controlPoints, {
            degree: this.degree
        });

        const points = curve.samplePoints(200);

        ctx.strokeStyle = this.colors.curve;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);

        for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
        }

        ctx.stroke();

        // 绘制曲率（可选装饰）
        this.drawCurvature(curve);
    }

    /**
     * 绘制曲率
     */
    drawCurvature(curve) {
        const ctx = this.ctx;
        const step = 10;

        ctx.strokeStyle = 'rgba(102, 126, 234, 0.3)';
        ctx.lineWidth = 1;

        for (let t = 0; t <= 1; t += 0.05) {
            const point = curve.evaluate(t);
            const kappa = curve.curvature ? curve.curvature(t) : 0;
            
            if (kappa > 0.1 && kappa < 10) {
                const der = curve.derivative ? curve.derivative(t) : {x: 0, y: 0};
                const len = MathUtils.vectorLength([der.x, der.y]);
                
                if (len > 0) {
                    const nx = -der.y / len;
                    const ny = der.x / len;
                    const radius = Math.min(50, 20 / kappa);

                    ctx.beginPath();
                    ctx.arc(
                        point.x + nx * radius,
                        point.y + ny * radius,
                        2,
                        0,
                        Math.PI * 2
                    );
                    ctx.fillStyle = 'rgba(102, 126, 234, 0.3)';
                    ctx.fill();
                }
            }
        }
    }

    /**
     * 绘制控制多边形
     */
    drawControlPolygon() {
        const ctx = this.ctx;

        ctx.strokeStyle = this.colors.controlPolygon;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);

        ctx.beginPath();
        ctx.moveTo(this.controlPoints[0].x, this.controlPoints[0].y);

        for (let i = 1; i < this.controlPoints.length; i++) {
            ctx.lineTo(this.controlPoints[i].x, this.controlPoints[i].y);
        }

        ctx.stroke();
        ctx.setLineDash([]);
    }

    /**
     * 绘制控制点
     */
    drawControlPoints() {
        const ctx = this.ctx;

        for (let i = 0; i < this.controlPoints.length; i++) {
            const point = this.controlPoints[i];
            
            // 绘制点
            ctx.beginPath();
            ctx.arc(point.x, point.y, i === this.selectedPoint ? 10 : 7, 0, Math.PI * 2);
            
            if (i === this.selectedPoint) {
                ctx.fillStyle = this.colors.controlPointSelected;
            } else {
                ctx.fillStyle = this.colors.controlPoint;
            }
            ctx.fill();

            // 绘制边框
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 2;
            ctx.stroke();

            // 绘制索引
            ctx.fillStyle = 'white';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(i.toString(), point.x, point.y);
        }
    }
}

// 初始化编辑器
let editor;

document.addEventListener('DOMContentLoaded', () => {
    editor = new CurveEditor('canvas');
});
