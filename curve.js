/**
 * 曲线算法库 - 核心计算几何算法
 * 实现贝塞尔曲线、B样条、Catmull-Rom样条
 * 全部手写实现，不依赖第三方库
 */

class BezierCurve {
    /**
     * 构造函数
     * @param {Array} controlPoints - 控制点数组 [{x, y}, ...]
     */
    constructor(controlPoints) {
        this.controlPoints = controlPoints.map(p => ({...p}));
        this.degree = controlPoints.length - 1;
    }

    /**
     * De Casteljau算法 - 递归版本
     * @param {number} t - 参数 [0, 1]
     * @returns {Object} 曲线上点 {x, y}
     */
    evaluateRecursive(t) {
        if (this.controlPoints.length === 1) {
            return {...this.controlPoints[0]};
        }

        // 递归计算中间点
        const newPoints = [];
        for (let i = 0; i < this.controlPoints.length - 1; i++) {
            const p1 = this.controlPoints[i];
            const p2 = this.controlPoints[i + 1];
            newPoints.push({
                x: (1 - t) * p1.x + t * p2.x,
                y: (1 - t) * p1.y + t * p2.y
            });
        }

        // 递归调用
        const subCurve = new BezierCurve(newPoints);
        return subCurve.evaluateRecursive(t);
    }

    /**
     * De Casteljau算法 - 迭代版本（更高效）
     * @param {number} t - 参数 [0, 1]
     * @returns {Object} 曲线上点 {x, y}
     */
    evaluateIterative(t) {
        const n = this.controlPoints.length;
        const points = this.controlPoints.map(p => [p.x, p.y]);

        // 逐层递推
        for (let level = 1; level < n; level++) {
            for (let i = 0; i < n - level; i++) {
                points[i][0] = (1 - t) * points[i][0] + t * points[i + 1][0];
                points[i][1] = (1 - t) * points[i][1] + t * points[i + 1][1];
            }
        }

        return {x: points[0][0], y: points[0][1]};
    }

    /**
     * 使用伯恩斯坦基多项式计算
     * @param {number} t - 参数 [0, 1]
     * @returns {Object} 曲线上点 {x, y}
     */
    evaluateBernstein(t) {
        const n = this.degree;
        let x = 0, y = 0;

        for (let i = 0; i <= n; i++) {
            const basis = MathUtils.bernsteinBasis(n, i, t);
            x += basis * this.controlPoints[i].x;
            y += basis * this.controlPoints[i].y;
        }

        return {x, y};
    }

    /**
     * 计算曲线的导数（切向量）
     * @param {number} t - 参数 [0, 1]
     * @returns {Object} 切向量 {x, y}
     */
    derivative(t) {
        const n = this.degree;
        if (n === 0) return {x: 0, y: 0};

        // 导数曲线的控制点
        const derivedPoints = [];
        for (let i = 0; i < n; i++) {
            derivedPoints.push({
                x: n * (this.controlPoints[i + 1].x - this.controlPoints[i].x),
                y: n * (this.controlPoints[i + 1].y - this.controlPoints[i].y)
            });
        }

        const derivedCurve = new BezierCurve(derivedPoints);
        return derivedCurve.evaluateIterative(t);
    }

    /**
     * 计算曲线的曲率
     * @param {number} t - 参数 [0, 1]
     * @returns {number} 曲率
     */
    curvature(t) {
        const d1 = this.derivative(t);
        const n = this.degree;
        
        if (n < 2) return 0;

        // 二阶导数
        const derivedPoints = [];
        for (let i = 0; i < n; i++) {
            derivedPoints.push({
                x: n * (this.controlPoints[i + 1].x - this.controlPoints[i].x),
                y: n * (this.controlPoints[i + 1].y - this.controlPoints[i].y)
            });
        }
        const derivedCurve = new BezierCurve(derivedPoints);
        const d2 = derivedCurve.derivative(t);

        // 曲率公式 κ = |x'y'' - y'x''| / (x'^2 + y'^2)^(3/2)
        const numerator = Math.abs(d1.x * d2.y - d1.y * d2.x);
        const denominator = Math.pow(d1.x * d1.x + d1.y * d1.y, 1.5);

        return denominator === 0 ? 0 : numerator / denominator;
    }

    /**
     * 分割曲线（de Casteljau分割）
     * @param {number} t - 分割点 [0, 1]
     * @returns {BezierCurve[]} 分割后的两条曲线
     */
    split(t) {
        const points = this.controlPoints.map(p => [{x: p.x, y: p.y}]);

        for (let level = 1; level <= this.degree; level++) {
            for (let i = 0; i <= this.degree - level; i++) {
                points[i].push({
                    x: (1 - t) * points[i][level - 1].x + t * points[i + 1][level - 1].x,
                    y: (1 - t) * points[i][level - 1].y + t * points[i + 1][level - 1].y
                });
            }
        }

        const leftPoints = [];
        const rightPoints = [];

        for (let i = 0; i <= this.degree; i++) {
            leftPoints.push(points[0][i]);
            rightPoints.push(points[i][this.degree - i]);
        }

        return [new BezierCurve(leftPoints), new BezierCurve(rightPoints)];
    }

    /**
     * 升高次数（degree elevation）
     * @returns {BezierCurve} 升高一次后的曲线
     */
    elevateDegree() {
        const n = this.degree;
        const newPoints = [];
        
        newPoints.push({...this.controlPoints[0]});

        for (let i = 1; i <= n; i++) {
            const ratio = i / (n + 1);
            newPoints.push({
                x: ratio * this.controlPoints[i].x + (1 - ratio) * this.controlPoints[i - 1].x,
                y: ratio * this.controlPoints[i].y + (1 - ratio) * this.controlPoints[i - 1].y
            });
        }

        newPoints.push({...this.controlPoints[n]});

        return new BezierCurve(newPoints);
    }

    /**
     * 获取曲线上的采样点
     * @param {number} numPoints - 采样点数
     * @returns {Array} 采样点数组
     */
    samplePoints(numPoints = 100) {
        const points = [];
        for (let i = 0; i <= numPoints; i++) {
            const t = i / numPoints;
            points.push(this.evaluateIterative(t));
        }
        return points;
    }
}


class BSplineCurve {
    /**
     * 构造函数
     * @param {Array} controlPoints - 控制点
     * @param {number} degree - 阶数
     * @param {Array} knots - 节点向量
     */
    constructor(controlPoints, degree, knots) {
        this.controlPoints = controlPoints.map(p => ({...p}));
        this.degree = degree;
        this.knots = knots;
        this.n = controlPoints.length - 1; // 控制点数量 - 1
        this.p = degree;
    }

    /**
     * 获取节点区间索引
     * @param {number} t - 参数值
     * @returns {number} 区间索引
     */
    findSpan(t) {
        const n = this.n;
        const p = this.p;
        
        if (t >= this.knots[n + 1]) {
            return n;
        }
        if (t <= this.knots[p]) {
            return p;
        }

        let low = p;
        let high = n + 1;
        let mid = Math.floor((low + high) / 2);

        while (t < this.knots[mid] || t >= this.knots[mid + 1]) {
            if (t < this.knots[mid]) {
                high = mid;
            } else {
                low = mid;
            }
            mid = Math.floor((low + high) / 2);
        }

        return mid;
    }

    /**
     * 计算基函数
     * @param {number} i - 基函数索引
     * @param {number} p - 阶数
     * @param {number} t - 参数值
     * @returns {number} 基函数值
     */
    basisFunction(i, p, t) {
        if (p === 0) {
            if (t >= this.knots[i] && t < this.knots[i + 1]) {
                return 1;
            }
            if (t === this.knots[this.knots.length - 1] && t === this.knots[i + 1]) {
                return 1;
            }
            return 0;
        }

        let result = 0;
        const denom1 = this.knots[i + p] - this.knots[i];
        const denom2 = this.knots[i + p + 1] - this.knots[i + 1];

        if (denom1 !== 0) {
            result += (t - this.knots[i]) / denom1 * this.basisFunction(i, p - 1, t);
        }
        if (denom2 !== 0) {
            result += (this.knots[i + p + 1] - t) / denom2 * this.basisFunction(i + 1, p - 1, t);
        }

        return result;
    }

    /**
     * 计算B样条曲线上的一点
     * @param {number} t - 参数 [0, 1]
     * @returns {Object} 曲线上点 {x, y}
     */
    evaluate(t) {
        const p = this.p;
        const n = this.n;
        
        // 缩放t到节点区间
        const tScaled = this.knots[p] + t * (this.knots[n + 1] - this.knots[p]);

        const span = this.findSpan(tScaled);
        const basis = [];

        for (let i = span - p; i <= span; i++) {
            basis.push(this.basisFunction(i, p, tScaled));
        }

        let x = 0, y = 0;
        for (let i = 0; i <= p; i++) {
            const idx = span - p + i;
            if (idx >= 0 && idx <= n) {
                x += basis[i] * this.controlPoints[idx].x;
                y += basis[i] * this.controlPoints[idx].y;
            }
        }

        return {x, y};
    }

    /**
     * 计算导数基函数
     * @param {number} i - 索引
     * @param {number} p - 阶数
     * @param {number} k - 导数阶数
     * @param {number} t - 参数值
     * @returns {number} 导数基函数值
     */
    basisFunctionDerivative(i, p, k, t) {
        if (k === 0) {
            return this.basisFunction(i, p, t);
        }

        let result = 0;
        const denom1 = this.knots[i + p] - this.knots[i];
        const denom2 = this.knots[i + p + 1] - this.knots[i + 1];

        if (denom1 !== 0) {
            result += (this.basisFunctionDerivative(i, p - 1, k - 1, t) - 
                      this.basisFunctionDerivative(i + 1, p - 1, k - 1, t)) / denom1;
        }
        if (denom2 !== 0) {
            result += (this.basisFunctionDerivative(i + 1, p - 1, k - 1, t) - 
                      this.basisFunctionDerivative(i + 2, p - 1, k - 1, t)) / denom2;
        }

        return result;
    }

    /**
     * 计算曲线的导数
     * @param {number} t - 参数
     * @returns {Object} 切向量 {x, y}
     */
    derivative(t) {
        const p = this.p;
        const n = this.n;
        
        const tScaled = this.knots[p] + t * (this.knots[n + 1] - this.knots[p]);
        const span = this.findSpan(tScaled);

        let x = 0, y = 0;
        for (let i = 0; i < p; i++) {
            const idx = span - p + i;
            if (idx >= 0 && idx <= n - 1) {
                const basisDer = this.basisFunctionDerivative(idx, p, 1, tScaled);
                x += basisDer * (this.controlPoints[idx + 1].x - this.controlPoints[idx].x);
                y += basisDer * (this.controlPoints[idx + 1].y - this.controlPoints[idx].y);
            }
        }

        return {x, y};
    }

    /**
     * 静态方法：生成均匀节点向量
     * @param {number} numPoints - 控制点数量
     * @param {number} degree - 阶数
     * @returns {Array} 节点向量
     */
    static uniformKnots(numPoints, degree) {
        const n = numPoints - 1;
        const m = n + degree + 1;
        const knots = new Array(m + 1);

        // 首尾节点重复p+1次
        for (let i = 0; i <= degree; i++) {
            knots[i] = 0;
            knots[m - i] = 1;
        }

        // 中间均匀分布
        const numInternalKnots = m - 2 * degree;
        for (let i = 1; i < numInternalKnots; i++) {
            knots[degree + i] = i / numInternalKnots;
        }

        return knots;
    }

    /**
     * 获取曲线上的采样点
     * @param {number} numPoints - 采样点数
     * @returns {Array} 采样点数组
     */
    samplePoints(numPoints = 100) {
        const points = [];
        for (let i = 0; i <= numPoints; i++) {
            const t = i / numPoints;
            points.push(this.evaluate(t));
        }
        return points;
    }
}


class CatmullRomSpline {
    /**
     * 构造函数
     * @param {Array} controlPoints - 控制点
     * @param {number} alpha - 张力参数 (0: 均匀, 0.5: 离心率, 1:  chord-length)
     */
    constructor(controlPoints, alpha = 0.5) {
        this.controlPoints = controlPoints.map(p => ({...p}));
        this.alpha = alpha;
    }

    /**
     * 计算节点参数值
     * @param {Object} p1 - 点1
     * @param {Object} p2 - 点2
     * @returns {number} 参数值
     */
    computeParam(p1, p2) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (this.alpha === 0) {
            return 0; // 均匀参数化
        } else if (this.alpha === 0.5) {
            return Math.sqrt(dist); // 离心率参数化
        } else {
            return dist; // 弦长参数化
        }
    }

    /**
     * 计算Catmull-Rom基函数
     * @param {number} t - 参数
     * @param {number} i - 段索引
     * @param {number} which - 基函数索引
     * @returns {number} 基函数值
     */
    basisFunctions(t, i, which) {
        // Catmull-Rom基函数使用标准定义
        const t_i = i;
        const t_i1 = i + 1;
        const t_i2 = i + 2;
        const t_i3 = i + 3;

        // 定义节点值
        const T = [0, 1, 2, 3]; // 简化的节点向量
        
        if (which === 0) {
            return this.mBasis(t, T[i], T[i1], T[i2], T[i3], -0.5);
        } else if (which === 1) {
            return this.mBasis(t, T[i1], T[i2], T[i3], T[0] + 4, 1.0);
        } else if (which === 2) {
            return this.mBasis(t, T[i2], T[i3], T[0] + 4, T[1] + 4, -0.5);
        } else {
            return this.mBasis(t, T[i3], T[0] + 4, T[1] + 4, T[2] + 4, 0);
        }
    }

    /**
     * 矩阵基函数
     */
    mBasis(t, t0, t1, t2, t3, m) {
        const a = m;
        const d = -m;
        const c = -3 * m + 1;
        const b = 3 * m - 2;

        const t3_term = a * Math.pow(t - t0, 3);
        const t2_term = b * Math.pow(t - t1, 3);
        const t1_term = c * Math.pow(t - t2, 3);
        const t0_term = d * Math.pow(t - t3, 3);

        const denom = 6 * (t1 - t0) * (t2 - t1) * (t3 - t2);

        if (denom === 0) return 0;

        return (t3_term - t2_term + t1_term - t0_term) / denom;
    }

    /**
     * 计算曲线上的一点（使用几何方法）
     * @param {number} t - 参数 [0, 1]
     * @param {number} segment - 段索引
     * @returns {Object} 曲线上点 {x, y}
     */
    evaluateSegment(t, segment) {
        const p = this.controlPoints;
        
        // 获取四个控制点（添加虚拟端点）
        const p0 = segment > 0 ? p[segment - 1] : p[0];
        const p1 = p[segment];
        const p2 = p[segment + 1];
        const p3 = segment < p.length - 2 ? p[segment + 2] : p[p.length - 1];

        // 计算切向量
        const t1 = {
            x: (p2.x - p0.x) / 2,
            y: (p2.y - p0.y) / 2
        };
        const t2 = {
            x: (p3.x - p1.x) / 2,
            y: (p3.y - p1.y) / 2
        };

        // Hermite插值
        const t2_val = t * t;
        const t3_val = t2_val * t;

        const h00 = 2 * t3_val - 3 * t2_val + 1;
        const h10 = t3_val - 2 * t2_val + t;
        const h01 = -2 * t3_val + 3 * t2_val;
        const h11 = t3_val - t2_val;

        return {
            x: h00 * p1.x + h10 * t1.x + h01 * p2.x + h11 * t2.x,
            y: h00 * p1.y + h10 * t1.y + h01 * p2.y + h11 * t2.y
        };
    }

    /**
     * 计算曲线上的一点
     * @param {number} t - 全局参数 [0, 1]
     * @returns {Object} 曲线上点 {x, y}
     */
    evaluate(t) {
        const n = this.controlPoints.length;
        
        if (n < 2) {
            return {...this.controlPoints[0] || {x: 0, y: 0}};
        }
        
        if (n === 2) {
            return MathUtils.lerp(
                [this.controlPoints[0].x, this.controlPoints[0].y],
                [this.controlPoints[1].x, this.controlPoints[1].y],
                t
            );
        }

        // 计算段索引
        const numSegments = n - 1;
        const segment = Math.min(Math.floor(t * numSegments), numSegments - 1);
        const localT = (t * numSegments) - segment;

        return this.evaluateSegment(localT, segment);
    }

    /**
     * 获取曲线上的采样点
     * @param {number} numPoints - 采样点数
     * @returns {Array} 采样点数组
     */
    samplePoints(numPoints = 100) {
        const points = [];
        for (let i = 0; i <= numPoints; i++) {
            const t = i / numPoints;
            points.push(this.evaluate(t));
        }
        return points;
    }
}


// 曲线工厂类
class CurveFactory {
    /**
     * 创建曲线实例
     * @param {string} type - 曲线类型
     * @param {Array} controlPoints - 控制点
     * @param {Object} options - 额外选项
     * @returns {Object} 曲线实例
     */
    static create(type, controlPoints, options = {}) {
        switch (type.toLowerCase()) {
            case 'bezier':
                return new BezierCurve(controlPoints);
            
            case 'bspline':
                const degree = options.degree || 3;
                const numPoints = controlPoints.length;
                if (numPoints <= degree) {
                    throw new Error('控制点数量必须大于阶数');
                }
                const knots = options.knots || BSplineCurve.uniformKnots(numPoints, degree);
                return new BSplineCurve(controlPoints, degree, knots);
            
            case 'catmull':
                return new CatmullRomSpline(controlPoints, options.alpha || 0.5);
            
            default:
                throw new Error(`不支持的曲线类型: ${type}`);
        }
    }

    /**
     * 计算曲线长度
     * @param {Object} curve - 曲线实例
     * @param {number} segments - 细分数
     * @returns {number} 曲线长度
     */
    static length(curve, segments = 100) {
        return MathUtils.curveLength((t) => curve.evaluate(t), segments);
    }

    /**
     * 计算曲线的包围盒
     * @param {Object} curve - 曲线实例
     * @param {number} samples - 采样数
     * @returns {Object} 包围盒 {minX, minY, maxX, maxY}
     */
    static boundingBox(curve, samples = 100) {
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        for (let i = 0; i <= samples; i++) {
            const t = i / samples;
            const point = curve.evaluate(t);
            minX = Math.min(minX, point.x);
            minY = Math.min(minY, point.y);
            maxX = Math.max(maxX, point.x);
            maxY = Math.max(maxY, point.y);
        }

        return {minX, minY, maxX, maxY};
    }
}
