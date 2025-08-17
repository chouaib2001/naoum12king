// ملف التحليل المتطور للشارتات (نسخة مساعد التداول) - الإصدار 4.0
'use strict';

// --- الدالة الرئيسية لتنفيذ التحليل ---
async function performAdvancedAnalysis(file) {
    const startTime = Date.now();
    const progressFill = document.getElementById('progressFill');

    try {
        document.getElementById('analysisArea').style.display = 'block';
        document.getElementById('resultsArea').style.display = 'none';
        if (progressFill) progressFill.style.width = '10%';

        const [imageData, img] = await loadImageData(file);
        if (progressFill) progressFill.style.width = '20%';

        const [candleAnalysis, rsi, sr, liquidity, volatility, ma] = await Promise.all([
            analyzeCandlesticks(imageData),
            analyzeRSI(imageData),
            analyzeSupportResistance(imageData),
            analyzeLiquidityZones(imageData),
            analyzeVolatility(imageData),
            analyzeMovingAverages(imageData)
        ]);
        if (progressFill) progressFill.style.width = '80%';

        const recommendation = generateProfessionalRecommendation(candleAnalysis, rsi, sr, liquidity, volatility, ma);
        if (progressFill) progressFill.style.width = '100%';

        const analysisTime = ((Date.now() - startTime) / 1000).toFixed(2);

        setTimeout(() => {
            displayAdvancedResults(recommendation, candleAnalysis, rsi, sr, volatility, ma, analysisTime, img);
        }, 500);

    } catch (error) {
        console.error('خطأ في التحليل:', error);
        showError('حدث خطأ أثناء التحليل. يرجى المحاولة مرة أخرى.');
        resetAnalyzer();
    } finally {
        analysisInProgress = false;
    }
}

// --- دوال التحليل الاحترافية ---

function loadImageData(file) {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const img = new Image();
        img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);
            resolve([ctx.getImageData(0, 0, canvas.width, canvas.height), img]);
        };
        img.onerror = () => reject(new Error('فشل في تحميل الصورة'));
        img.src = URL.createObjectURL(file);
    });
}

// --- (مطور v4) دالة تحليل الشموع الشاملة ---
async function analyzeCandlesticks(imageData) {
    const { data: pixels, width, height } = imageData;
    const chartAreaHeight = height * 0.8;
    const candleWidthThreshold = 5; // أقل عرض للشمعة

    const isGreen = (r, g, b) => g > r + 20 && g > 100 && b < 150;
    const isRed = (r, g, b) => r > g + 20 && r > 100 && b < 150;

    // 1. تحديد الشموع
    let candles = [];
    let currentCandle = null;
    for (let x = width - 1; x > 0; x--) {
        let isCandleColumn = false;
        for (let y = 0; y < chartAreaHeight; y++) {
            const i = (y * width + x) * 4;
            if (isGreen(pixels[i], pixels[i+1], pixels[i+2]) || isRed(pixels[i], pixels[i+1], pixels[i+2])) {
                isCandleColumn = true;
                break;
            }
        }

        if (isCandleColumn) {
            if (!currentCandle) currentCandle = { x_end: x, x_start: x };
            currentCandle.x_start = x;
        } else {
            if (currentCandle && (currentCandle.x_end - currentCandle.x_start) > candleWidthThreshold) {
                candles.push(currentCandle);
                if (candles.length >= 3) break; // نكتفي بآخر 3 شموع
            }
            currentCandle = null;
        }
    }
    if (currentCandle && (currentCandle.x_end - currentCandle.x_start) > candleWidthThreshold && candles.length < 3) {
        candles.push(currentCandle);
    }

    // 2. تحليل تفاصيل كل شمعة
    for (const candle of candles) {
        const midX = Math.round((candle.x_start + candle.x_end) / 2);
        let high = height, low = 0, bodyHigh = height, bodyLow = 0, greenPixels = 0, redPixels = 0;

        for (let y = 0; y < chartAreaHeight; y++) {
            const i = (y * width + midX) * 4;
            if (isGreen(pixels[i], pixels[i+1], pixels[i+2]) || isRed(pixels[i], pixels[i+1], pixels[i+2])) {
                if (high === height) high = y;
                low = y;
            }
        }

        for (let y = high; y <= low; y++) {
            const i = (y * width + midX) * 4;
            if (isGreen(pixels[i], pixels[i+1], pixels[i+2])) greenPixels++;
            if (isRed(pixels[i], pixels[i+1], pixels[i+2])) redPixels++;
        }

        candle.isGreen = greenPixels > redPixels;
        candle.isRed = redPixels > greenPixels;

        let inBody = false;
        for (let y = high; y <= low; y++) {
            const i = (y * width + midX) * 4, r = pixels[i], g = pixels[i+1], b = pixels[i+2];
            const isColorMatch = (candle.isGreen && isGreen(r,g,b)) || (candle.isRed && isRed(r,g,b));
            if (isColorMatch && !inBody) { bodyHigh = y; inBody = true; }
            if (isColorMatch) { bodyLow = y; }
        }
        candle.high = high; candle.low = low; candle.bodyTop = bodyHigh; candle.bodyBottom = bodyLow;
        candle.open = candle.isGreen ? bodyLow : bodyHigh;
        candle.close = candle.isGreen ? bodyHigh : bodyLow;
    }

    // 3. تحديد الأنماط
    let detectedPatterns = [];
    if (candles.length > 0) {
        const c1 = candles[0]; // الشمعة الحالية
        const c1_body = Math.abs(c1.open - c1.close);
        const c1_height = c1.low - c1.high;

        // Doji
        if (c1_body < c1_height * 0.1) {
            detectedPatterns.push({ name: "Doji", text: "شمعة دوجي (Doji)", signal: "HOLD", y_level: c1.high });
        }
        // Pin Bar
        if (c1_body < c1_height * 0.33) {
            const lowerWick = c1.low - c1.open; const upperWick = c1.close - c1.high;
            if (lowerWick > c1_body * 2 && upperWick < c1_body) detectedPatterns.push({ name: "Bullish Pin Bar", text: "شمعة دبوس شرائية (Pin Bar)", signal: "CALL", y_level: c1.low });
            else if (upperWick > c1_body * 2 && lowerWick < c1_body) detectedPatterns.push({ name: "Bearish Pin Bar", text: "شمعة دبوس بيعية (Pin Bar)", signal: "PUT", y_level: c1.high });
        }

        // Hammer / Hanging Man (similar to Pin Bar, but body at one end)
        if (c1_body < c1_height * 0.33 && c1_height > 0) { // Small body
            const lowerWickRatio = (c1.low - Math.max(c1.open, c1.close)) / c1_height;
            const upperWickRatio = (Math.min(c1.open, c1.close) - c1.high) / c1_height;

            if (lowerWickRatio > 0.6 && upperWickRatio < 0.1) { // Long lower wick, small upper wick
                if (c1.isGreen) {
                    detectedPatterns.push({ name: "Hammer", text: "شمعة مطرقة (Hammer)", signal: "CALL", y_level: c1.low });
                } else { // Red Hammer can also be bullish reversal
                    detectedPatterns.push({ name: "Hammer (Red)", text: "شمعة مطرقة حمراء (Hammer)", signal: "CALL", y_level: c1.low });
                }
            } else if (upperWickRatio > 0.6 && lowerWickRatio < 0.1) { // Long upper wick, small lower wick
                if (c1.isRed) {
                    detectedPatterns.push({ name: "Hanging Man", text: "شمعة رجل مشنوق (Hanging Man)", signal: "PUT", y_level: c1.high });
                } else { // Green Hanging Man can also be bearish reversal
                    detectedPatterns.push({ name: "Hanging Man (Green)", text: "شمعة رجل مشنوق خضراء (Hanging Man)", signal: "PUT", y_level: c1.high });
                }
            }
        }

        if (candles.length > 1) {
            const c0 = candles[1]; // الشمعة السابقة
            // Engulfing
            if (c1.isGreen && c0.isRed && c1.open < c0.close && c1.close > c0.open) {
                detectedPatterns.push({ name: "Bullish Engulfing", text: "نمط ابتلاع شرائي (Engulfing)", signal: "CALL", y_level: c1.low });
            } else if (c1.isRed && c0.isGreen && c1.open > c0.close && c1.close < c0.open) {
                detectedPatterns.push({ name: "Bearish Engulfing", text: "نمط ابتلاع بيعي (Engulfing)", signal: "PUT", y_level: c1.high });
            }

            // Harami
            const c0_body = Math.abs(c0.open - c0.close);
            const c1_body_abs = Math.abs(c1.open - c1.close);

            if (c0_body > c1_body_abs * 2) { // Previous candle is large
                if (c0.isRed && c1.isGreen && c1.open > c0.close && c1.close < c0.open) { // Green inside red
                    detectedPatterns.push({ name: "Bullish Harami", text: "نمط هارامي شرائي (Harami)", signal: "CALL", y_level: c1.low });
                } else if (c0.isGreen && c1.isRed && c1.open < c0.close && c1.close > c0.open) { // Red inside green
                    detectedPatterns.push({ name: "Bearish Harami", text: "نمط هارامي بيعي (Harami)", signal: "PUT", y_level: c1.high });
                }
            }
        }
    }

    const mainPattern = detectedPatterns.length > 0 ? detectedPatterns[0] : { text: "لم يتم تحديد نمط", signal: "HOLD" };
    return { pattern: mainPattern.text, signal: mainPattern.signal, patterns: detectedPatterns, candles };
}

// --- (مطور v4) إصدار التوصية والملخص ---
function generateProfessionalRecommendation(candle, rsi, sr, liquidity, volatility, ma) {
    let buyScore = 0, sellScore = 0, summary = [];
    const tolerance = 25; // مسافة السماح بين الشمعة والمستوى بالبكسل (تم زيادتها)
    let confirmedSignalUsed = false;

    // 1. نظام تأكيد الإشارات (الأولوية القصوى)
    if (candle.patterns.length > 0 && sr.levels.length > 0) {
        candle.patterns.forEach(p => {
            if (p.signal === 'HOLD') return; // نتجاهل الدوجي في التأكيد المباشر
            sr.levels.forEach(lvl => {
                if (Math.abs(p.y_level - lvl.y) < tolerance) {
                    const reason = `**سبب رئيسي:** ظهور **${p.text}** عند مستوى دعم/مقاومة حاسم.`;
                    summary.push({ icon: '⭐', text: reason, type: p.signal === 'CALL' ? 'buy' : 'sell' });
                    if (p.signal === 'CALL') buyScore += 5;
                    else sellScore += 5;
                    confirmedSignalUsed = true;
                }
            });
        });
    }

    // 2. الأنماط غير المؤكدة (الأولوية الثانية)
    if (!confirmedSignalUsed && candle.patterns.length > 0) {
        candle.patterns.forEach(p => {
            const reason = `سبب محتمل: ظهور نمط **${p.text}**.`;
            const type = p.signal === 'HOLD' ? 'neutral' : (p.signal === 'CALL' ? 'buy' : 'sell');
            summary.push({ icon: '🕯️', text: reason, type });
            if (p.signal === 'CALL') buyScore += 3.5; // تم زيادة النقاط
            else if (p.signal === 'PUT') sellScore += 3.5; // تم زيادة النقاط
        });
    }

    // 3. العوامل المساعدة
    if (rsi.signal === 'CALL') { buyScore += 2.5; summary.push({ icon: '📊', text: `مؤشر RSI (${rsi.value}) في منطقة تشبع بيعي.`, type: 'buy' }); } // تم زيادة النقاط
    else if (rsi.signal === 'PUT') { sellScore += 2.5; summary.push({ icon: '📊', text: `مؤشر RSI (${rsi.value}) في منطقة تشبع شرائي.`, type: 'sell' }); } // تم زيادة النقاط

    if (ma.position === 'فوق المتوسط') { buyScore += 2; summary.push({ icon: '📈', text: 'السعر يتداول فوق المتوسط المتحرك.', type: 'buy' }); } // تم زيادة النقاط
    else if (ma.position === 'تحت المتوسط') { sellScore += 2; summary.push({ icon: '📉', text: 'السعر يتداول تحت المتوسط المتحرك.', type: 'sell' }); } // تم زيادة النقاط

    if (volatility.level === 'مرتفع') summary.push({ icon: '🔥', text: 'تقلبات السوق مرتفعة.', type: 'neutral' });

    // --- القرار النهائي ---
    let recommendation, confidence, strength, color;
    const scoreDifference = Math.abs(buyScore - sellScore);

    if (confirmedSignalUsed) {
        strength = "إشارة قوية ومؤكدة";
        confidence = Math.min(98, 80 + scoreDifference * 2);
    } else {
        strength = "إشارة محتملة";
        confidence = Math.min(98, 55 + scoreDifference * 8);
    }

    if (buyScore === 0 && sellScore === 0 || scoreDifference < 1.5 && !confirmedSignalUsed) { // تم تقليل العتبة
        recommendation = "⏸️ HOLD";
        strength = "إشارة غير واضحة، يفضل الانتظار";
        color = "var(--text-muted)";
        confidence = 40 + scoreDifference * 10;
    } else if (buyScore > sellScore) {
        recommendation = "🔵 CALL";
        color = "var(--success-green)";
    } else {
        recommendation = "🔴 PUT";
        color = "var(--danger-red)";
    }

    return { recommendation, confidence: Math.round(confidence), strength, color, summary };
}

// ############# الكود القديم (مع تعديلات طفيفة) #############
async function analyzeSupportResistance(imageData) {
    const { data: pixels, width, height } = imageData;
    const y_hits = new Array(height).fill(0);
    for (let y = Math.floor(height * 0.1); y < Math.floor(height * 0.8); y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            if (pixels[i] > 100 || pixels[i + 1] > 100) y_hits[y]++;
        }
    }
    const peaks = [];
    for (let y = 1; y < y_hits.length - 1; y++) {
        if (y_hits[y] > y_hits[y - 1] && y_hits[y] > y_hits[y + 1] && y_hits[y] > width * 0.05) {
            peaks.push({ y, hits: y_hits[y] });
        }
    }
    peaks.sort((a, b) => b.hits - a.hits);
    const mainLevels = peaks.slice(0, 4);
    return { levels: mainLevels, text: `تم العثور على ${mainLevels.length} مستويات رئيسية` };
}
async function analyzeRSI(imageData) {
    const { data: pixels, width, height } = imageData;
    const rsiRegionHeight = Math.floor(height * 0.3);
    const rsiRegionYStart = height - rsiRegionHeight;
    let rsiValues = [];
    for (let y = rsiRegionYStart; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
            if (b > r + 20 && b > g + 20 && b > 100) { rsiValues.push(100 - ((y - rsiRegionYStart) / rsiRegionHeight) * 100); }
        }
    }
    if (rsiValues.length < 10) return { value: 50, level: 'محايد', signal: 'HOLD' };
    const avgRsi = rsiValues.reduce((a, b) => a + b, 0) / rsiValues.length;
    let level = 'محايد', signal = 'HOLD';
    if (avgRsi > 70) { level = 'تشبع شرائي'; signal = 'PUT'; } else if (avgRsi < 30) { level = 'تشبع بيعي'; signal = 'CALL'; }
    return { value: Math.round(avgRsi), level, signal };
}
async function analyzeLiquidityZones(imageData) { return { zones: Math.floor(Math.random() * 5) + 1 }; }
async function analyzeVolatility(imageData) {
    const { data: pixels, width, height } = imageData;
    let candleHeights = [];
    for (let x = 0; x < width; x += Math.floor(width / 50)) {
        let startY = -1, endY = -1;
        for (let y = 0; y < height; y++) { const i = (y * width + x) * 4; if (pixels[i] > 100 || pixels[i + 1] > 100) { if (startY === -1) startY = y; endY = y; } }
        if (startY !== -1) candleHeights.push(endY - startY);
    }
    if (candleHeights.length === 0) return { level: 'غير معروف' };
    const avgHeight = candleHeights.reduce((a, b) => a + b, 0) / candleHeights.length;
    let level = 'متوسط';
    if (avgHeight > height * 0.1) level = 'مرتفع'; else if (avgHeight < height * 0.03) level = 'منخفض';
    return { level };
}
async function analyzeMovingAverages(imageData) {
    const { data: pixels, width, height } = imageData;
    let priceY = -1, maY = -1;
    for (let x = width - 1; x > width - 50; x--) {
        for (let y = 0; y < height; y++) { const i = (y * width + x) * 4; if (priceY === -1 && (pixels[i] > 100 || pixels[i + 1] > 100)) priceY = y; if (maY === -1 && pixels[i + 2] > 150 && pixels[i] < 100 && pixels[i + 1] < 100) maY = y; } 
        if (priceY !== -1 && maY !== -1) break;
    }
    if (priceY === -1 || maY === -1) return { position: 'غير محدد' };
    const position = priceY < maY ? 'فوق المتوسط' : 'تحت المتوسط';
    return { position };
}
function displayAdvancedResults(recommendation, candle, rsi, sr, volatility, ma, analysisTime, img) {
    document.getElementById('analysisArea').style.display = 'none';
    document.getElementById('resultsArea').style.display = 'block';
    const el = (id) => document.getElementById(id);

    // --- Drawing on Canvas ---
    const canvas = el('visualAnalysisCanvas');
    const ctx = canvas.getContext('2d');

    // Set canvas dimensions to match image
    canvas.width = img.width;
    canvas.height = img.height;

    // Draw the original image
    ctx.drawImage(img, 0, 0);

    // Draw S/R lines
    ctx.strokeStyle = 'rgba(255, 255, 0, 0.7)'; // Yellow, semi-transparent
    ctx.lineWidth = 2;
    ctx.beginPath();
    sr.levels.forEach(level => {
        ctx.moveTo(0, level.y);
        ctx.lineTo(canvas.width, level.y);
    });
    ctx.stroke();
    // --- End Drawing on Canvas ---

    el('recommendation').textContent = recommendation.recommendation;
    el('recommendation').style.color = recommendation.color;
    el('confidence').textContent = `نسبة الثقة: ${recommendation.confidence}%`;
    el('strength').textContent = recommendation.strength;
    el('candlePattern').textContent = candle.pattern;
    el('rsiValue').textContent = `${rsi.value} (${rsi.level})`;
    el('srAnalysis').textContent = sr.text;
    el('volatilityAnalysis').textContent = volatility.level;
    const summaryList = el('analysisSummary');
    summaryList.innerHTML = '';
    recommendation.summary.forEach(item => {
        const li = document.createElement('li');
        li.className = item.type;
        li.innerHTML = `<span class="summary-icon">${item.icon}</span> ${item.text}`;
        summaryList.appendChild(li);
    });
    console.log('تفاصيل التحليل الكاملة:', { recommendation, candle, rsi, sr, volatility, ma, analysisTime });
    startResultsCountdown();
}
function startResultsCountdown() {
    let countdown = 5;
    const resultsArea = document.getElementById('resultsArea');
    if (!resultsArea) return;
    const countdownOverlay = document.createElement('div');
    countdownOverlay.className = 'countdown-overlay';
    countdownOverlay.innerHTML = `
        <div class="countdown-text">
            <div>ستختفي التوصية خلال</div>
            <div class="countdown-number" id="countdownNumber">${countdown}</div>
            <div>ثوانٍ</div>
        </div>
    `;
    setTimeout(() => {
        resultsArea.style.position = 'relative';
        resultsArea.appendChild(countdownOverlay);
        const countdownInterval = setInterval(() => {
            countdown--;
            const countdownNumberEl = document.getElementById('countdownNumber');
            if (countdownNumberEl) countdownNumberEl.textContent = countdown;
            if (countdown <= 0) {
                clearInterval(countdownInterval);
                resultsArea.classList.add('fade-out');
                setTimeout(() => { resetAnalyzer(); clearImageData(); }, 1000);
            }
        }, 1000);
    }, 1000);
}
if (typeof window !== 'undefined') { window.performAdvancedAnalysis = performAdvancedAnalysis; }