// ملف JavaScript منفصل لتحسين الأداء
'use strict';

// متغيرات عامة
let currentImageURL = null;
let analysisInProgress = false;

// إنشاء الشبكة العصبية في الخلفية
function createNeuralNetwork() {
    const network = document.getElementById('neuralNetwork');
    if (!network) return;

    const nodeCount = window.innerWidth < 768 ? 15 : 20;

    for (let i = 0; i < nodeCount; i++) {
        const node = document.createElement('div');
        node.className = 'node';
        node.style.left = Math.random() * 100 + '%';
        node.style.top = Math.random() * 100 + '%';
        node.style.animationDelay = Math.random() * 3 + 's';
        network.appendChild(node);

        // إضافة اتصالات
        if (i > 0) {
            const connection = document.createElement('div');
            connection.className = 'connection';
            connection.style.left = Math.random() * 100 + '%';
            connection.style.top = Math.random() * 100 + '%';
            connection.style.width = Math.random() * 200 + 50 + 'px';
            connection.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
            connection.style.animationDelay = Math.random() * 4 + 's';
            network.appendChild(connection);
        }
    }
}

// تهيئة الموقع
function initializeApp() {
    // إنشاء الشبكة العصبية
    createNeuralNetwork();

    // إضافة مستمعي الأحداث
    setupEventListeners();

    // تحسين الأداء
    optimizePerformance();
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
    // مستمع لرفع الملفات بالسحب والإفلات
    const uploadArea = document.getElementById('uploadArea');
    if (uploadArea) {
        uploadArea.addEventListener('dragover', handleDragOver);
        uploadArea.addEventListener('dragleave', handleDragLeave);
        uploadArea.addEventListener('drop', handleDrop);
    }

    // مستمع لتغيير حجم النافذة
    window.addEventListener('resize', debounce(handleResize, 250));

    // مستمع للوحة المفاتيح
    document.addEventListener('keydown', handleKeyDown);
}

// معالج السحب فوق المنطقة
function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
}

// معالج مغادرة منطقة السحب
function handleDragLeave(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
}

// معالج إسقاط الملف
function handleDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        analyzeImage(files[0]);
    }
}

// معالج تغيير حجم النافذة
function handleResize() {
    // إعادة إنشاء الشبكة العصبية للشاشات الصغيرة
    const network = document.getElementById('neuralNetwork');
    if (network && network.children.length > 0) {
        network.innerHTML = '';
        createNeuralNetwork();
    }
}

// معالج لوحة المفاتيح
function handleKeyDown(e) {
    // إغلاق النافذة بالضغط على Escape
    if (e.key === 'Escape') {
        closeAnalyzer();
    }

    // فتح النافذة بالضغط على Enter أو Space
    if ((e.key === 'Enter' || e.key === ' ') && !document.getElementById('analyzerWindow').style.display) {
        e.preventDefault();
        openAnalyzer();
    }
}

// تحسين الأداء
function optimizePerformance() {
    // تأخير تحميل الخطوط
    if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
            const link = document.createElement('link');
            link.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;900&display=swap';
            link.rel = 'stylesheet';
            document.head.appendChild(link);
        });
    }

    // تحسين الصور
    if ('loading' in HTMLImageElement.prototype) {
        const images = document.querySelectorAll('img');
        images.forEach(img => {
            img.loading = 'lazy';
        });
    }
}

// دالة debounce لتحسين الأداء
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// فتح محلل الشارتات
function openAnalyzer() {
    const analyzerWindow = document.getElementById('analyzerWindow');
    if (analyzerWindow) {
        analyzerWindow.style.display = 'block';
        analyzerWindow.setAttribute('aria-hidden', 'false');

        // التركيز على النافذة
        const firstFocusable = analyzerWindow.querySelector('button, input, [tabindex]');
        if (firstFocusable) {
            firstFocusable.focus();
        }
    }
}

// إغلاق محلل الشارتات
function closeAnalyzer() {
    const analyzerWindow = document.getElementById('analyzerWindow');
    if (analyzerWindow) {
        analyzerWindow.style.display = 'none';
        analyzerWindow.setAttribute('aria-hidden', 'true');
        resetAnalyzer();
    }
}

// إعادة تعيين المحلل
function resetAnalyzer() {
    if (analysisInProgress) return;

    // إظهار منطقة الرفع وإخفاء الباقي
    const uploadArea = document.getElementById('uploadArea');
    const analysisArea = document.getElementById('analysisArea');
    const resultsArea = document.getElementById('resultsArea');

    if (uploadArea) uploadArea.style.display = 'block';
    if (analysisArea) analysisArea.style.display = 'none';
    if (resultsArea) resultsArea.style.display = 'none';

    // إزالة تأثير الاختفاء
    if (resultsArea) {
        resultsArea.classList.remove('fade-out');
        resultsArea.style.position = 'static';
    }

    // إزالة عنصر العد التنازلي إن وجد
    const countdownOverlay = document.querySelector('.countdown-overlay');
    if (countdownOverlay) {
        countdownOverlay.remove();
    }

    // إعادة تعيين الخطوات
    for (let i = 1; i <= 5; i++) {
        const step = document.getElementById('step' + i);
        if (step) step.classList.remove('active');
    }

    const progressFill = document.getElementById('progressFill');
    if (progressFill) progressFill.style.width = '0%';

    // مسح بيانات الصورة
    clearImageData();

    console.log('🔄 تم إعادة تعيين المحلل');
}

// مسح بيانات الصورة
function clearImageData() {
    if (currentImageURL) {
        URL.revokeObjectURL(currentImageURL);
        currentImageURL = null;
    }

    const fileInput = document.getElementById('fileInput');
    if (fileInput) {
        fileInput.value = '';
    }
}

// تحليل الصورة
function analyzeImage(file) {
    if (!file || analysisInProgress) return;

    // التحقق من نوع الملف
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/bmp'];
    if (!allowedTypes.includes(file.type)) {
        showError('نوع الملف غير مدعوم. يرجى رفع صورة بصيغة JPG, PNG, WEBP, أو BMP');
        return;
    }

    // التحقق من حجم الملف (أقل من 10MB)
    if (file.size > 10 * 1024 * 1024) {
        showError('حجم الملف كبير جداً. يرجى رفع صورة أقل من 10MB');
        return;
    }

    analysisInProgress = true;

    // حفظ URL الصورة مؤقتاً
    currentImageURL = URL.createObjectURL(file);

    // إخفاء منطقة الرفع وإظهار التحليل
    const uploadArea = document.getElementById('uploadArea');
    const analysisArea = document.getElementById('analysisArea');

    if (uploadArea) uploadArea.style.display = 'none';
    if (analysisArea) analysisArea.style.display = 'block';

    // بدء التحليل المتطور
    performAdvancedAnalysis(file);

    console.log('📁 تم رفع الصورة:', {
        name: file.name,
        size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
        type: file.type
    });
}

// عرض رسالة خطأ
function showError(message) {
    alert(message); // يمكن تحسينها لاحقاً بنافذة مخصصة
}

// تهيئة التطبيق عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', initializeApp);

// تصدير الدوال للاستخدام العام
window.openAnalyzer = openAnalyzer;
window.closeAnalyzer = closeAnalyzer;
window.resetAnalyzer = resetAnalyzer;
window.analyzeImage = analyzeImage;