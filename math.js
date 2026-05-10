/**
 * 数学工具库 - 计算几何基础算法
 * 包含向量运算、矩阵运算、几何计算等基础函数
 * 全部手写实现，不依赖第三方库
 */

const MathUtils = {
    /**
     * 向量加法
     * @param {number[]} a - 第一个向量
     * @param {number[]} b - 第二个向量
     * @returns {number[]} 结果向量
     */
    vectorAdd: function(a, b) {
        if (a.length !== b.length) {
            throw new Error('向量维度不匹配');
        }
        const result = new Array(a.length);
        for (let i = 0; i < a.length; i++) {
            result[i] = a[i] + b[i];
        }
        return result;
    },

    /**
     * 向量减法
     * @param {number[]} a - 第一个向量
     * @param {number[]} b - 第二个向量
     * @returns {number[]} 结果向量
     */
    vectorSub: function(a, b) {
        if (a.length !== b.length) {
            throw new Error('向量维度不匹配');
        }
        const result = new Array(a.length);
        for (let i = 0; i < a.length; i++) {
            result[i] = a[i] - b[i];
        }
        return result;
    },

    /**
     * 向量数乘
     * @param {number[]} v - 向量
     * @param {number} scalar - 标量
     * @returns {number[]} 结果向量
     */
    vectorScale: function(v, scalar) {
        const result = new Array(v.length);
        for (let i = 0; i < v.length; i++) {
            result[i] = v[i] * scalar;
        }
        return result;
    },

    /**
     * 向量点积
     * @param {number[]} a - 第一个向量
     * @param {number[]} b - 第二个向量
     * @returns {number} 点积结果
     */
    dotProduct: function(a, b) {
        if (a.length !== b.length) {
            throw new Error('向量维度不匹配');
        }
        let sum = 0;
        for (let i = 0; i < a.length; i++) {
            sum += a[i] * b[i];
        }
        return sum;
    },

    /**
     * 向量叉积（仅适用于3D向量）
     * @param {number[]} a - 第一个3D向量
     * @param {number[]} b - 第二个3D向量
     * @returns {number[]} 叉积结果
     */
    crossProduct: function(a, b) {
        if (a.length !== 3 || b.length !== 3) {
            throw new Error('叉积仅支持3D向量');
        }
        return [
            a[1] * b[2] - a[2] * b[1],
            a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0]
        ];
    },

    /**
     * 向量长度（模）
     * @param {number[]} v - 向量
     * @returns {number} 向量长度
     */
    vectorLength: function(v) {
        let sum = 0;
        for (let i = 0; i < v.length; i++) {
            sum += v[i] * v[i];
        }
        return Math.sqrt(sum);
    },

    /**
     * 向量归一化
     * @param {number[]} v - 向量
     * @returns {number[]} 归一化后的向量
     */
    normalize: function(v) {
        const len = this.vectorLength(v);
        if (len === 0) {
            throw new Error('零向量无法归一化');
        }
        return this.vectorScale(v, 1 / len);
    },

    /**
     * 向量线性插值 (LERP)
     * @param {number[]} a - 起始向量
     * @param {number[]} b - 结束向量
     * @param {number} t - 插值参数 [0, 1]
     * @returns {number[]} 插值结果
     */
    lerp: function(a, b, t) {
        return this.vectorAdd(
            this.vectorScale(a, 1 - t),
            this.vectorScale(b, t)
        );
    },

    /**
     * 矩阵乘法
     * @param {number[][]} A - 左矩阵 m×n
     * @param {number[][]} B - 右矩阵 n×p
     * @returns {number[][]} 结果矩阵 m×p
     */
    matrixMultiply: function(A, B) {
        const m = A.length;
        const n = B.length;
        const p = B[0].length;

        if (A[0].length !== n) {
            throw new Error('矩阵维度不匹配');
        }

        const result = new Array(m);
        for (let i = 0; i < m; i++) {
            result[i] = new Array(p);
            for (let j = 0; j < p; j++) {
                let sum = 0;
                for (let k = 0; k < n; k++) {
                    sum += A[i][k] * B[k][j];
                }
                result[i][j] = sum;
            }
        }
        return result;
    },

    /**
     * 创建单位矩阵
     * @param {number} n - 矩阵大小
     * @returns {number[][]} n×n单位矩阵
     */
    identityMatrix: function(n) {
        const result = new Array(n);
        for (let i = 0; i < n; i++) {
            result[i] = new Array(n);
            for (let j = 0; j < n; j++) {
                result[i][j] = i === j ? 1 : 0;
            }
        }
        return result;
    },

    /**
     * 高斯消元求解线性方程组
     * @param {number[][]} A - 系数矩阵
     * @param {number[]} b - 常数向量
     * @returns {number[]} 解向量
     */
    gaussianElimination: function(A, b) {
        const n = b.length;
        const aug = A.map((row, i) => [...row, b[i]]);

        // 前向消去
        for (let i = 0; i < n; i++) {
            // 找主元
            let maxRow = i;
            for (let k = i + 1; k < n; k++) {
                if (Math.abs(aug[k][i]) > Math.abs(aug[maxRow][i])) {
                    maxRow = k;
                }
            }
            [aug[i], aug[maxRow]] = [aug[maxRow], aug[i]];

            // 消元
            for (let k = i + 1; k < n; k++) {
                const factor = aug[k][i] / aug[i][i];
                for (let j = i; j <= n; j++) {
                    aug[k][j] -= factor * aug[i][j];
                }
            }
        }

        // 回代求解
        const x = new Array(n);
        for (let i = n - 1; i >= 0; i--) {
            x[i] = aug[i][n];
            for (let j = i + 1; j < n; j++) {
                x[i] -= aug[i][j] * x[j];
            }
            x[i] /= aug[i][i];
        }

        return x;
    },

    /**
     * 计算两点之间的距离
     * @param {Object} p1 - 第一个点 {x, y}
     * @param {Object} p2 - 第二个点 {x, y}
     * @returns {number} 距离
     */
    distance: function(p1, p2) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        return Math.sqrt(dx * dx + dy * dy);
    },

    /**
     * 计算点到线段的距离
     * @param {Object} point - 点 {x, y}
     * @param {Object} lineStart - 线段起点 {x, y}
     * @param {Object} lineEnd - 线段终点 {x, y}
     * @returns {number} 最短距离
     */
    pointToSegmentDistance: function(point, lineStart, lineEnd) {
        const A = point.x - lineStart.x;
        const B = point.y - lineStart.y;
        const C = lineEnd.x - lineStart.x;
        const D = lineEnd.y - lineStart.y;

        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        let param = -1;

        if (lenSq !== 0) {
            param = dot / lenSq;
        }

        let xx, yy;

        if (param < 0) {
            xx = lineStart.x;
            yy = lineStart.y;
        } else if (param > 1) {
            xx = lineEnd.x;
            yy = lineEnd.y;
        } else {
            xx = lineStart.x + param * C;
            yy = lineStart.y + param * D;
        }

        return this.distance(point, {x: xx, y: yy});
    },

    /**
     * 计算多项式的值（霍纳法则）
     * @param {number[]} coeffs - 系数数组 [a0, a1, a2, ..., an]
     * @param {number} x - 自变量
     * @returns {number} 多项式值
     */
    hornerEvaluate: function(coeffs, x) {
        let result = coeffs[coeffs.length - 1];
        for (let i = coeffs.length - 2; i >= 0; i--) {
            result = result * x + coeffs[i];
        }
        return result;
    },

    /**
     * 阶乘
     * @param {number} n - 非负整数
     * @returns {number} n!
     */
    factorial: function(n) {
        if (n < 0) throw new Error('负数没有阶乘');
        if (n === 0 || n === 1) return 1;
        let result = 1;
        for (let i = 2; i <= n; i++) {
            result *= i;
        }
        return result;
    },

    /**
     * 组合数 C(n, k)
     * @param {number} n - 总数
     * @param {number} k - 选择数
     * @returns {number} 组合数
     */
    binomial: function(n, k) {
        if (k < 0 || k > n) return 0;
        if (k === 0 || k === n) return 1;
        
        // 使用公式 C(n,k) = C(n,k-1) * (n-k+1) / k 避免大数溢出
        let result = 1;
        for (let i = 0; i < k; i++) {
            result = result * (n - i) / (i + 1);
        }
        return result;
    },

    /**
     * 生成伯恩斯坦基多项式
     * @param {number} n - 阶数
     * @param {number} i - 索引
     * @param {number} t - 参数
     * @returns {number} 伯恩斯坦基多项式值
     */
    bernsteinBasis: function(n, i, t) {
        return this.binomial(n, i) * Math.pow(t, i) * Math.pow(1 - t, n - i);
    },

    /**
     * 计算曲线长度（数值积分）
     * @param {Function} curveFunc - 曲线函数，返回点 {x, y}
     * @param {number} segments - 细分数
     * @returns {number} 曲线长度
     */
    curveLength: function(curveFunc, segments = 100) {
        let length = 0;
        let prevPoint = curveFunc(0);

        for (let i = 1; i <= segments; i++) {
            const t = i / segments;
            const point = curveFunc(t);
            length += this.distance(prevPoint, point);
            prevPoint = point;
        }

        return length;
    }
};
