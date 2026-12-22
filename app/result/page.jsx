
'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import Reveal from "@/components/Reveal";
import { Loader2, Download, ArrowLeft, Printer, User } from 'lucide-react';

const API_BASE_URL = 'https://aback-xi.vercel.app'; 

const A4_WIDTH = 794;
const A4_HEIGHT = 1123;

// ==========================================
// STUDENT PHOTO URL
// ==========================================

const buildStudentPhotoUrl = (student) => {
    if (!student) return null;

    if (student.profileImage?.url) {
        const url = student.profileImage.url;

        if (url.startsWith('http')) return url;

        return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
    }

    if (
        typeof student.profileImage === 'string' &&
        student.profileImage.trim()
    ) {
        const url = student.profileImage;

        if (url.startsWith('http')) return url;

        return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
    }

    if (student.id != null) {
        return `${API_BASE_URL}/uploads/students/${student.id}/profile-image`;
    }

    return null;
};

// ==========================================
// STUDENT PHOTO
// ==========================================

const StudentPhotoPrint = ({ src, studentName }) => {
    const [imgError, setImgError] = useState(false);

    if (!src || imgError) {
        return (
            <div className="w-[80px] h-[96px] border-2 border-gray-400 bg-gray-50 flex items-center justify-center rounded-sm">
                <User className="w-8 h-8 text-gray-300" />
            </div>
        );
    }

    return (
        <div className="w-[80px] h-[96px] border-2 border-gray-800 bg-gray-50 rounded-sm overflow-hidden">
            <img
                src={src}
                alt={`${studentName}'s Photo`}
                className="w-full h-full object-cover"
                onError={() => setImgError(true)}
            />
        </div>
    );
};

// ==========================================
// MAIN RESULT CHECKER
// ==========================================

export default function ResultCheckerPage() {
    const [formData, setFormData] = useState({
        schoolCode: 'datforte',
        admissionNumber: '',
        pin: ''
    });

    const [loading, setLoading] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState('');
    const [resultData, setResultData] = useState(null);
    const [siteInfo, setSiteInfo] = useState(null);

    const printRef = useRef(null);

    const [previewScale, setPreviewScale] = useState(1);
    const [previewHeight, setPreviewHeight] = useState(A4_HEIGHT);

    // ==========================================
    // RESPONSIVE A4 PREVIEW
    // ==========================================

    useEffect(() => {
        const updatePreview = () => {
            const availableWidth = Math.max(240, window.innerWidth - 32);

            const scale = Math.min(1, availableWidth / A4_WIDTH);

            setPreviewScale(scale);

            const card = printRef.current;

            if (card) {
                setPreviewHeight(
                    Math.max(
                        A4_HEIGHT,
                        card.scrollHeight,
                        card.offsetHeight
                    )
                );
            }
        };

        updatePreview();

        const card = printRef.current;
        let observer;

        if (card && typeof ResizeObserver !== 'undefined') {
            observer = new ResizeObserver(updatePreview);
            observer.observe(card);
        }

        window.addEventListener('resize', updatePreview);

        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', updatePreview);
        };
    }, [resultData]);

    // ==========================================
    // FETCH SCHOOL INFORMATION
    // ==========================================

    useEffect(() => {
        const fetchSiteInfo = async () => {
            try {
                const response = await fetch(
                    `${API_BASE_URL}/public/site-info?schoolCode=${formData.schoolCode}`,
                    { cache: 'no-store' }
                );

                const data = await response.json();

                if (data.success && data.data) {
                    setSiteInfo(data.data);
                }
            } catch (err) {
                console.error('Failed to fetch site information:', err);
            }
        };

        fetchSiteInfo();
    }, [formData.schoolCode]);

    // ==========================================
    // SCHOOL LOGO
    // ==========================================

    const logoUrl = useMemo(() => {
        const logo = siteInfo?.schoolLogo;

        if (logo?.url) {
            return logo.url.startsWith('http')
                ? logo.url
                : `${API_BASE_URL}${logo.url.startsWith('/') ? '' : '/'}${logo.url}`;
        }

        if (typeof logo === 'string' && logo.trim()) {
            return logo.startsWith('http')
                ? logo
                : `${API_BASE_URL}${logo.startsWith('/') ? '' : '/'}${logo}`;
        }

        return '/logo.jpeg';
    }, [siteInfo]);

    // ==========================================
    // FORM CHANGE
    // ==========================================

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // ==========================================
    // CHECK RESULT
    // ==========================================

    const handleCheckResult = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError('');
        setResultData(null);

        try {
            const response = await fetch(
                `${API_BASE_URL}/public/check-result`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || 'Failed to check result. Please try again.'
                );
            }

            setResultData(data.data);

        } catch (err) {
            setError(err.message);

        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // FORMAT DATE
    // ==========================================

    const formatDate = (date) => {
        if (!date) return 'N/A';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return 'N/A';
        }

        return parsedDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    // ==========================================
    // PRINT THE SAME REPORT DESIGN
    // ==========================================

    const handlePrint = () => {
        const element = printRef.current;

        if (!element) return;

        const contentWidth = Math.max(
            element.scrollWidth,
            element.getBoundingClientRect().width
        );

        const contentHeight = Math.max(
            element.scrollHeight,
            element.getBoundingClientRect().height
        );

        const printableWidth = 718;
        const printableHeight = 1080;

        const scale = Math.min(
            1,
            printableWidth / contentWidth,
            printableHeight / contentHeight
        );

        element.style.setProperty('--a4-print-scale', String(scale));

        const cleanup = () => {
            element.style.removeProperty('--a4-print-scale');
            window.removeEventListener('afterprint', cleanup);
        };

        window.addEventListener('afterprint', cleanup);

        requestAnimationFrame(() => {
            window.print();
            window.setTimeout(cleanup, 4000);
        });
    };

    // ==========================================
    // DOWNLOAD PDF
    // ==========================================

    const handleDownloadPDF = async () => {
        const element = printRef.current;

        if (!element || !resultData || isGenerating) return;

        setIsGenerating(true);

        let exportWrapper = null;
        let canvas = null;

        try {
            const html2canvas = (await import('html2canvas-pro')).default;
            const { jsPDF } = await import('jspdf');

            if (document.fonts?.ready) {
                await document.fonts.ready;
            }

            const waitForImages = async (container) => {
                const images = Array.from(container.querySelectorAll('img'));

                await Promise.all(
                    images.map((img) => {
                        if (img.complete && img.naturalWidth > 0) {
                            return Promise.resolve();
                        }

                        return new Promise((resolve) => {
                            img.onload = resolve;
                            img.onerror = resolve;
                        });
                    })
                );
            };

            await waitForImages(element);

            // Clone the exact visible report.
            const exportCard = element.cloneNode(true);

            exportCard.id = 'report-card-pdf-export';

            Object.assign(exportCard.style, {
                width: `${A4_WIDTH}px`,
                minWidth: `${A4_WIDTH}px`,
                maxWidth: `${A4_WIDTH}px`,
                minHeight: `${A4_HEIGHT}px`,
                height: 'auto',
                boxSizing: 'border-box',
                margin: '0',
                transform: 'none',
                transformOrigin: 'top left',
                flex: 'none',
                position: 'relative',
                left: '0',
                top: '0',
                overflow: 'visible',
                backgroundColor: '#ffffff'
            });

            // The export container keeps the original report dimensions.
            exportWrapper = document.createElement('div');

            Object.assign(exportWrapper.style, {
                position: 'fixed',
                left: '-10000px',
                top: '0',
                width: `${A4_WIDTH}px`,
                minWidth: `${A4_WIDTH}px`,
                maxWidth: `${A4_WIDTH}px`,
                height: 'auto',
                overflow: 'visible',
                backgroundColor: '#ffffff',
                zIndex: '-1',
                pointerEvents: 'none'
            });

            exportWrapper.appendChild(exportCard);
            document.body.appendChild(exportWrapper);

            await waitForImages(exportCard);

            await new Promise((resolve) => {
                requestAnimationFrame(() => {
                    requestAnimationFrame(resolve);
                });
            });

            const captureHeight = Math.max(
                A4_HEIGHT,
                exportCard.scrollHeight,
                exportCard.offsetHeight
            );

            canvas = await html2canvas(exportCard, {
                scale: 2,
                width: A4_WIDTH,
                height: captureHeight,
                windowWidth: 1200,
                windowHeight: Math.max(1600, captureHeight + 100),
                useCORS: true,
                allowTaint: false,
                backgroundColor: '#ffffff',
                logging: false,
                scrollX: 0,
                scrollY: 0
            });

            if (!canvas.width || !canvas.height) {
                throw new Error(
                    'The report could not be captured. Please try again.'
                );
            }

            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
                compress: true
            });

            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();

            // Fit the complete report on one A4 page.
            const scale = Math.min(
                pageWidth / canvas.width,
                pageHeight / canvas.height
            );

            const imageWidth = canvas.width * scale;
            const imageHeight = canvas.height * scale;

            const x = (pageWidth - imageWidth) / 2;
            const y = (pageHeight - imageHeight) / 2;

            const imageData = canvas.toDataURL('image/jpeg', 0.98);

            pdf.addImage(
                imageData,
                'JPEG',
                x,
                y,
                imageWidth,
                imageHeight,
                undefined,
                'FAST'
            );

            const lastName = resultData.student?.lastName || 'Student';
            const firstName = resultData.student?.firstName || '';

            pdf.save(`Report_Card_${lastName}_${firstName}.pdf`);

        } catch (err) {
            console.error('Error generating PDF:', err);

            alert(
                'Failed to generate PDF. Please try the Print option instead.'
            );

        } finally {
            if (canvas) {
                canvas.width = 0;
                canvas.height = 0;
            }

            if (exportWrapper?.parentNode) {
                exportWrapper.parentNode.removeChild(exportWrapper);
            }

            setIsGenerating(false);
        }
    };

    // ==========================================
    // RESULT CALCULATIONS
    // ==========================================

    const totalScoreObtained =
        resultData?.results?.reduce(
            (acc, curr) => acc + (curr.totalScore || 0),
            0
        ) || 0;

    const averageScore =
        resultData?.results?.length
            ? (
                totalScoreObtained /
                resultData.results.length
            ).toFixed(1)
            : '0.0';

    const totalScoreObtainable =
        (resultData?.results?.length || 0) * 100;

    // ==========================================
    // PSYCHOMOTOR DATA
    // ==========================================

    const defaultPsychomotor = useMemo(() => [
        { skill: 'Handwriting' },
        { skill: 'Sports' },
        { skill: 'Drawing & Painting' },
        { skill: 'Music & Drama' },
        { skill: 'Crafts' },
        { skill: 'Cleanliness' },
        { skill: 'Punctuality' },
        { skill: 'Politeness' }
    ], []);

    // ==========================================
    // STUDENT INFORMATION
    // ==========================================

    const studentPhotoUrl = resultData
        ? buildStudentPhotoUrl(resultData.student)
        : null;

    const studentFullName = resultData
        ? `${resultData.student?.firstName ?? ''} ${resultData.student?.lastName ?? ''}`.trim()
        : '';

    // ==========================================
    // ATTENDANCE
    // ==========================================

    const getAbsentDays = (present, total) => {
        if (
            present === '' ||
            present === undefined ||
            present === null ||
            total === '' ||
            total === undefined ||
            total === null ||
            total === 0
        ) {
            return '';
        }

        return Math.max(0, total - present);
    };

    const attendanceData =
        resultData?.attendance ||
        resultData?.student?.attendance ||
        {};

    const timesSchoolOpen = attendanceData?.timesOpen ?? '';
    const timesPresent = attendanceData?.timesPresent ?? '';

    const timesAbsent = getAbsentDays(
        timesPresent,
        timesSchoolOpen
    );

    // ==========================================
    // RENDER PAGE
    // ==========================================

    return (
        <div className="w-full overflow-x-hidden">

            {/* HERO HEADER */}

            <div className="bg-[#1a365d] text-white py-24 text-center relative overflow-hidden print:hidden">

                <div
                    className="absolute inset-0 bg-cover bg-center opacity-20"
                    style={{
                        backgroundImage: "url('https://images.unsplash.com/photo-1503676260728-c8a05bf9d5f3?ixlib=rb-4.0.3&auto=format&fit=crop&w=1740&q=80')"
                    }}
                />

                <div className="relative z-10">

                    <h1 className="text-5xl font-bold tracking-tight">
                        Result Checker
                    </h1>

                    <div className="w-20 h-1 bg-[#c9952b] mx-auto mt-6 rounded-full" />

                    <p className="mt-6 text-lg text-blue-100">
                        Enter your details to view your academic report card
                    </p>

                </div>
            </div>

            {/* MAIN CONTAINER */}

            <div className="max-w-7xl mx-auto px-4 py-24 print:p-0 print:m-0 print:max-w-none">

                {resultData ? (

                    <div className="flex flex-col items-center">

                        {/* SCREEN CONTROLS */}

                        <div className="flex flex-wrap justify-center gap-3 mb-8 w-full max-w-4xl print:hidden">

                            <button
                                onClick={() => setResultData(null)}
                                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#1a365d] bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                                <ArrowLeft className="h-4 w-4" />
                                Back
                            </button>

                            <button
                                onClick={handlePrint}
                                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1a365d] rounded-lg hover:bg-[#2c5282]"
                            >
                                <Printer className="h-4 w-4" />
                                Print
                            </button>

                            <button
                                onClick={handleDownloadPDF}
                                disabled={isGenerating}
                                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2c5282] rounded-lg hover:bg-[#1a365d] disabled:opacity-70"
                            >
                                {isGenerating ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <Download className="h-4 w-4" />
                                        Download PDF
                                    </>
                                )}
                            </button>

                        </div>

                        {/* PIN INFORMATION */}

                        <div className="w-full max-w-4xl bg-amber-50 border border-amber-300 text-amber-800 text-center font-bold py-3 rounded-lg mb-8 print:hidden">

                            {resultData.trialsLeft > 0
                                ? `You have ${resultData.trialsLeft} view(s) left for this PIN.`
                                : 'This was your last view. Your PIN has now expired.'
                            }

                        </div>

                        {/* SHARED A4 REPORT CARD */}

                        <Reveal className="w-full flex justify-center print:block">

                            <div
                                className="report-card-preview-viewport w-full flex justify-center overflow-visible"
                                style={{
                                    height: `${previewHeight * previewScale}px`
                                }}
                            >

                                <div
                                    className="report-card-preview-scaled flex-shrink-0"
                                    style={{
                                        width: `${A4_WIDTH}px`,
                                        minHeight: `${A4_HEIGHT}px`,
                                        height: 'auto',
                                        transform: `scale(${previewScale})`,
                                        transformOrigin: 'top center'
                                    }}
                                >

                                    <div
                                        id="report-card-printable"
                                        ref={printRef}
                                        className="a4-report-card bg-white"
                                    >

                                        {/* SHARED REPORT CSS */}

                                        <style>{`

                                            /* ======================================
                                               OUTER REPORT BORDER
                                            ====================================== */

                                            #report-card-printable,
                                            .a4-report-card {
                                                width: ${A4_WIDTH}px !important;
                                                min-width: ${A4_WIDTH}px !important;
                                                max-width: ${A4_WIDTH}px !important;
                                                min-height: ${A4_HEIGHT}px !important;
                                                box-sizing: border-box !important;
                                                flex: 0 0 ${A4_WIDTH}px !important;
                                                background: #ffffff !important;
                                                margin: 0 !important;
                                                position: relative !important;
                                                overflow: visible !important;

                                                /* NEW OUTER BORDER */
                                                border: 2px solid #1a365d !important;
                                                padding: 18px !important;

                                                /* Same border in browser and PDF */
                                                -webkit-print-color-adjust: exact !important;
                                                print-color-adjust: exact !important;
                                            }

                                            .report-card-preview-viewport {
                                                width: 100%;
                                                position: relative;
                                                display: flex;
                                                justify-content: center;
                                                align-items: flex-start;
                                            }

                                            .report-card-preview-scaled {
                                                width: ${A4_WIDTH}px !important;
                                                min-width: ${A4_WIDTH}px !important;
                                                flex: 0 0 ${A4_WIDTH}px !important;
                                                transform-origin: top center;
                                            }

                                            /* ======================================
                                               MOBILE: SCALE THE COMPLETE A4 REPORT
                                            ====================================== */

                                            @media screen and (max-width: 850px) {

                                                #report-card-printable {
                                                    width: ${A4_WIDTH}px !important;
                                                    min-width: ${A4_WIDTH}px !important;
                                                    max-width: ${A4_WIDTH}px !important;
                                                }

                                                #report-card-printable .grid.grid-cols-2 {
                                                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                                                }

                                                #report-card-printable .grid.grid-cols-3 {
                                                    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                                                }

                                                #report-card-printable header > div.flex {
                                                    flex-direction: row !important;
                                                    align-items: flex-start !important;
                                                }

                                                #report-card-printable table {
                                                    width: 100% !important;
                                                    min-width: 0 !important;
                                                    table-layout: fixed !important;
                                                }

                                                #report-card-printable footer > div.grid.grid-cols-2 {
                                                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                                                }
                                            }

                                            /* ======================================
                                               PRINT
                                            ====================================== */

                                            @media print {

                                                @page {
                                                    size: A4 portrait;
                                                    margin: 5mm;
                                                }

                                                html,
                                                body {
                                                    width: 100% !important;
                                                    height: auto !important;
                                                    margin: 0 !important;
                                                    padding: 0 !important;
                                                    overflow: hidden !important;
                                                    background: #ffffff !important;
                                                }

                                                body * {
                                                    visibility: hidden !important;
                                                }

                                                #report-card-printable,
                                                #report-card-printable * {
                                                    visibility: visible !important;
                                                }

                                                .report-card-preview-viewport {
                                                    display: block !important;
                                                    width: ${A4_WIDTH}px !important;
                                                    height: auto !important;
                                                    overflow: visible !important;
                                                    margin: 0 auto !important;
                                                }

                                                .report-card-preview-scaled {
                                                    display: block !important;
                                                    width: ${A4_WIDTH}px !important;
                                                    height: auto !important;
                                                    transform: none !important;
                                                    margin: 0 auto !important;
                                                    padding: 0 !important;
                                                }

                                                #report-card-printable {
                                                    width: ${A4_WIDTH}px !important;
                                                    min-width: ${A4_WIDTH}px !important;
                                                    max-width: ${A4_WIDTH}px !important;
                                                    min-height: ${A4_HEIGHT}px !important;
                                                    margin: 0 auto !important;
                                                    transform: scale(var(--a4-print-scale, 1)) !important;
                                                    transform-origin: top center !important;
                                                    break-inside: avoid !important;
                                                    page-break-inside: avoid !important;
                                                    border: 2px solid #1a365d !important;
                                                }

                                                .print\\:hidden {
                                                    display: none !important;
                                                }

                                                img {
                                                    print-color-adjust: exact !important;
                                                    -webkit-print-color-adjust: exact !important;
                                                }

                                                table,
                                                tr,
                                                td,
                                                th,
                                                section,
                                                footer,
                                                header {
                                                    break-inside: avoid !important;
                                                    page-break-inside: avoid !important;
                                                }
                                            }

                                        `}</style>

                                        {/* SCHOOL HEADER */}

                                        <header className="relative pb-3 mb-3">

                                            <div className="h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#c9952b] to-transparent mb-3" />

                                            <div className="flex justify-between items-start gap-3">

                                                <div className="w-16 h-16 flex-shrink-0 pt-1">

                                                    <img
                                                        src={logoUrl}
                                                        alt="School Logo"
                                                        width={64}
                                                        height={64}
                                                        crossOrigin="anonymous"
                                                        className="rounded-full border-2 border-[#c9952b] shadow-sm object-contain w-16 h-16"
                                                    />

                                                </div>

                                                <div className="flex-1 text-center min-w-0">

                                                    <h1
                                                        className="text-lg font-bold uppercase tracking-wide text-[#1a365d]"
                                                        style={{ fontFamily: 'Georgia, serif' }}
                                                    >
                                                        {siteInfo?.schoolName?.toUpperCase() || 'FOUNTAIN HILLS SCHOOLS'}
                                                    </h1>

                                                    {siteInfo?.schoolMotto && (
                                                        <p className="text-[9px] italic text-gray-500 mt-0.5">
                                                            "{siteInfo.schoolMotto}"
                                                        </p>
                                                    )}

                                                    <p className="text-[10px] text-gray-600 mt-1">
                                                        {siteInfo
                                                            ? `${siteInfo.address || ''}${siteInfo.state ? ', ' + siteInfo.state : ''}${siteInfo.country ? ', ' + siteInfo.country : ''}`.replace(/^,\s*/, '').trim() || 'Address not set'
                                                            : '123 Education Avenue, Lagos, Nigeria'
                                                        }
                                                    </p>

                                                    <h2 className="text-xs font-bold uppercase tracking-widest text-[#c9952b] mt-2">
                                                        STUDENT ACADEMIC REPORT CARD
                                                    </h2>

                                                    <div className="inline-flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-full px-4 py-1 mt-2 text-[11px] text-gray-600">

                                                        <span>
                                                            Term: <strong className="text-[#1a365d]">{resultData.term?.name || 'N/A'}</strong>
                                                        </span>

                                                        <span className="w-px h-3 bg-gray-300" />

                                                        <span>
                                                            Session: <strong className="text-[#1a365d]">{resultData.session?.name || 'N/A'}</strong>
                                                        </span>

                                                    </div>

                                                </div>

                                                <div className="flex-shrink-0 pt-1">

                                                    <StudentPhotoPrint
                                                        src={studentPhotoUrl}
                                                        studentName={studentFullName}
                                                    />

                                                </div>

                                            </div>

                                            <div className="h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#c9952b] to-transparent mt-3" />

                                        </header>

                                        {/* BIO DATA */}

                                        <section className="grid grid-cols-2 gap-x-5 gap-y-2 bg-gray-50 border border-gray-200 rounded-lg p-3 my-3">

                                            <div className="flex flex-col">
                                                <span className="text-[9px] font-semibold uppercase tracking-wide text-gray-500">
                                                    Name of Student
                                                </span>
                                                <span className="text-sm font-bold text-[#1a365d]">
                                                    {resultData.student?.lastName} {resultData.student?.firstName}
                                                </span>
                                            </div>

                                            <div className="flex flex-col">
                                                <span className="text-[9px] font-semibold uppercase tracking-wide text-gray-500">
                                                    Admission No.
                                                </span>
                                                <span className="text-sm font-bold text-gray-900">
                                                    {resultData.student?.admissionNumber || 'N/A'}
                                                </span>
                                            </div>

                                            <div className="flex flex-col">
                                                <span className="text-[9px] font-semibold uppercase tracking-wide text-gray-500">
                                                    Class
                                                </span>
                                                <span className="text-sm font-bold text-gray-900">
                                                    {resultData.student?.className || 'N/A'}
                                                </span>
                                            </div>

                                            <div className="flex flex-col">
                                                <span className="text-[9px] font-semibold uppercase tracking-wide text-gray-500">
                                                    Gender
                                                </span>
                                                <span className="text-sm font-bold text-gray-900">
                                                    {resultData.student?.gender || 'N/A'}
                                                </span>
                                            </div>

                                        </section>

                                        {/* SUBJECT GRADES */}

                                        <div className="my-3">

                                            <table className="w-full border-collapse text-[10px] table-fixed">

                                                <thead>

                                                    <tr className="bg-[#1a365d] text-white">

                                                        <th rowSpan={2} className="p-1 border border-white/20 w-7">
                                                            S/N
                                                        </th>

                                                        <th rowSpan={2} className="p-1 border border-white/20 text-left">
                                                            SUBJECTS
                                                        </th>

                                                        <th colSpan={4} className="p-1 border border-white/20 text-center bg-[#2c5282]">
                                                            CONTINUOUS ASSESSMENT (40)
                                                        </th>

                                                        <th rowSpan={2} className="p-1 border border-white/20 w-10">
                                                            EXAM<br />(60)
                                                        </th>

                                                        <th rowSpan={2} className="p-1 border border-white/20 w-10">
                                                            TOTAL<br />(100)
                                                        </th>

                                                        <th rowSpan={2} className="p-1 border border-white/20 w-9">
                                                            GRADE
                                                        </th>

                                                        <th rowSpan={2} className="p-1 border border-white/20">
                                                            REMARK
                                                        </th>

                                                    </tr>

                                                    <tr className="bg-[#2c5282] text-white">

                                                        <th className="p-1 border border-white/20 text-[8px]">
                                                            Test<br />(20)
                                                        </th>

                                                        <th className="p-1 border border-white/20 text-[8px]">
                                                            Notes<br />(10)
                                                        </th>

                                                        <th className="p-1 border border-white/20 text-[8px]">
                                                            Assign<br />(10)
                                                        </th>

                                                        <th className="p-1 border border-white/20 text-[8px]">
                                                            Total<br />(40)
                                                        </th>

                                                    </tr>

                                                </thead>

                                                <tbody>

                                                    {resultData.results?.map((sub, i) => (

                                                        <tr key={i} className="even:bg-gray-50">

                                                            <td className="p-1 border border-gray-200 text-center">
                                                                {i + 1}
                                                            </td>

                                                            <td className="p-1 border border-gray-200 font-semibold text-gray-900">
                                                                {sub.subject?.name || 'N/A'}
                                                            </td>

                                                            <td className="p-1 border border-gray-200 text-center">
                                                                {sub.testScore}
                                                            </td>

                                                            <td className="p-1 border border-gray-200 text-center">
                                                                {sub.noteTakingScore}
                                                            </td>

                                                            <td className="p-1 border border-gray-200 text-center">
                                                                {sub.assignmentScore}
                                                            </td>

                                                            <td className="p-1 border border-gray-200 text-center font-bold">
                                                                {sub.totalCA}
                                                            </td>

                                                            <td className="p-1 border border-gray-200 text-center font-bold">
                                                                {sub.examScore}
                                                            </td>

                                                            <td className="p-1 border border-gray-200 text-center font-extrabold text-[#1a365d] bg-blue-50">
                                                                {sub.totalScore}
                                                            </td>

                                                            <td className="p-1 border border-gray-200 text-center font-bold text-[#1a365d]">
                                                                {sub.grade}
                                                            </td>

                                                            <td className="p-1 border border-gray-200 text-[9px] italic text-gray-500">
                                                                {sub.remark}
                                                            </td>

                                                        </tr>

                                                    ))}

                                                </tbody>

                                                <tfoot>

                                                    <tr className="bg-gray-100 font-bold">

                                                        <td colSpan={7} className="p-1 border border-gray-300 text-right text-[9px] uppercase">
                                                            TOTAL SCORE OBTAINABLE:
                                                        </td>

                                                        <td className="p-1 border border-gray-300 text-center text-[#1a365d]">
                                                            {totalScoreObtainable}
                                                        </td>

                                                        <td colSpan={2} />

                                                    </tr>

                                                    <tr className="bg-gray-100 font-bold">

                                                        <td colSpan={7} className="p-1 border border-gray-300 text-right text-[9px] uppercase">
                                                            TOTAL SCORE OBTAINED:
                                                        </td>

                                                        <td className="p-1 border border-gray-300 text-center text-[#1a365d]">
                                                            {totalScoreObtained}
                                                        </td>

                                                        <td colSpan={2} />

                                                    </tr>

                                                    <tr className="bg-gray-100 font-bold">

                                                        <td colSpan={7} className="p-1 border border-gray-300 text-right text-[9px] uppercase">
                                                            STUDENT AVERAGE:
                                                        </td>

                                                        <td className="p-1 border border-gray-300 text-center text-[#1a365d]">
                                                            {averageScore}%
                                                        </td>

                                                        <td colSpan={2} />

                                                    </tr>

                                                </tfoot>

                                            </table>

                                        </div>

                                        {/* GRADING SCALE */}

                                        <div className="flex items-center gap-2 p-2 bg-gradient-to-r from-blue-50 to-green-50 border-l-4 border-[#c9952b] mb-3 flex-wrap">

                                            <span className="text-[10px] font-bold uppercase text-[#1a365d]">
                                                GRADING SCALE:
                                            </span>

                                            <span className="text-[10px] text-gray-600">
                                                A (Excellent) | B (Very Good) | C (Good) | D (Fair) | E (Poor) | F (Fail)
                                            </span>

                                        </div>

                                        {/* ATTENDANCE */}

                                        <section className="my-3">

                                            <div className="inline-block text-[11px] font-bold uppercase tracking-wide text-[#1a365d] border-b-2 border-[#c9952b] pb-1 mb-2">
                                                ATTENDANCE RECORD
                                            </div>

                                            <div className="grid grid-cols-3 gap-2">

                                                <div className="flex flex-col items-center gap-1 p-2 bg-gray-50 border border-gray-200 rounded-lg text-center">

                                                    <span className="text-[9px] font-semibold uppercase text-gray-500">
                                                        No. of Times School Opened
                                                    </span>

                                                    <span className="text-xl font-extrabold text-[#1a365d]" style={{ fontFamily: 'Courier New, monospace' }}>
                                                        {timesSchoolOpen !== '' ? timesSchoolOpen : '––––'}
                                                    </span>

                                                </div>

                                                <div className="flex flex-col items-center gap-1 p-2 bg-gray-50 border border-gray-200 rounded-lg text-center">

                                                    <span className="text-[9px] font-semibold uppercase text-gray-500">
                                                        No. of Times Present
                                                    </span>

                                                    <span className="text-xl font-extrabold text-green-600" style={{ fontFamily: 'Courier New, monospace' }}>
                                                        {timesPresent !== '' ? timesPresent : '––––'}
                                                    </span>

                                                </div>

                                                <div className="flex flex-col items-center gap-1 p-2 bg-gray-50 border border-gray-200 rounded-lg text-center">

                                                    <span className="text-[9px] font-semibold uppercase text-gray-500">
                                                        No. of Times Absent
                                                    </span>

                                                    <span className="text-xl font-extrabold text-red-600" style={{ fontFamily: 'Courier New, monospace' }}>
                                                        {timesAbsent !== '' ? timesAbsent : '––––'}
                                                    </span>

                                                </div>

                                            </div>

                                        </section>

                                        {/* PSYCHOMOTOR */}

                                        <section className="my-3">

                                            <div className="inline-block text-[11px] font-bold uppercase tracking-wide text-[#1a365d] border-b-2 border-[#c9952b] pb-1 mb-1">
                                                PSYCHOMOTOR / AFFECTIVE DOMAIN
                                            </div>

                                            <div className="text-[9px] text-gray-500 mb-2">
                                                Rating Key: <strong>A</strong> – Excellent | <strong>B</strong> – Very Good | <strong>C</strong> – Good | <strong>D</strong> – Fair | <strong>E</strong> – Poor
                                            </div>

                                            <table className="w-full border-collapse text-[10px]">

                                                <thead>

                                                    <tr className="bg-[#1a365d] text-white">

                                                        <th className="p-1 border border-white/20 w-7">S/N</th>
                                                        <th className="p-1 border border-white/20 text-left">Skill / Trait</th>
                                                        <th className="p-1 border border-white/20 w-10">Rating</th>

                                                        <th className="p-1 border border-white/20 w-7">S/N</th>
                                                        <th className="p-1 border border-white/20 text-left">Skill / Trait</th>
                                                        <th className="p-1 border border-white/20 w-10">Rating</th>

                                                    </tr>

                                                </thead>

                                                <tbody>

                                                    {(() => {
                                                        const half = Math.ceil(defaultPsychomotor.length / 2);

                                                        const left = defaultPsychomotor.slice(0, half);
                                                        const right = defaultPsychomotor.slice(half);

                                                        return Array.from(
                                                            {
                                                                length: Math.max(left.length, right.length)
                                                            },
                                                            (_, idx) => (

                                                                <tr key={idx} className="even:bg-gray-50">

                                                                    <td className="p-1 border border-gray-200 text-center font-semibold">
                                                                        {idx + 1}
                                                                    </td>

                                                                    <td className="p-1 border border-gray-200 font-medium">
                                                                        {left[idx]?.skill || ''}
                                                                    </td>

                                                                    <td className="p-1 border border-gray-200 text-center">
                                                                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#1a365d] text-white font-bold text-[9px]">
                                                                            –
                                                                        </span>
                                                                    </td>

                                                                    <td className="p-1 border border-gray-200 text-center font-semibold">
                                                                        {half + idx + 1}
                                                                    </td>

                                                                    <td className="p-1 border border-gray-200 font-medium">
                                                                        {right[idx]?.skill || ''}
                                                                    </td>

                                                                    <td className="p-1 border border-gray-200 text-center">
                                                                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#1a365d] text-white font-bold text-[9px]">
                                                                            –
                                                                        </span>
                                                                    </td>

                                                                </tr>

                                                            )
                                                        );
                                                    })()}

                                                </tbody>

                                            </table>

                                        </section>

                                        {/* TEACHER AND PRINCIPAL COMMENTS */}

                                        <div className="grid grid-cols-2 gap-3 my-3">

                                            <div className="p-2 border border-gray-300 rounded-lg bg-white flex flex-col gap-2">

                                                <div className="text-[9px] font-bold uppercase text-[#1a365d] border-b border-gray-200 pb-1">
                                                    CLASS TEACHER'S COMMENT
                                                </div>

                                                <div className="text-[10px] text-gray-900 leading-relaxed min-h-[36px]">

                                                    {resultData.classTeacherComment?.comment ? (
                                                        <>
                                                            <strong className="text-[#1a365d]">
                                                                {resultData.student?.lastName} {resultData.student?.firstName}
                                                            </strong>
                                                            {' — '}
                                                            {resultData.classTeacherComment.comment}
                                                        </>
                                                    ) : (
                                                        <span className="text-gray-300">
                                                            ....................................................
                                                        </span>
                                                    )}

                                                </div>

                                                <div className="flex flex-col items-end gap-0.5 mt-1">

                                                    <div className="w-24 h-px bg-black" />

                                                    <span className="text-[9px] font-bold uppercase text-gray-500">
                                                        Class Teacher
                                                    </span>

                                                </div>

                                            </div>

                                            <div className="p-2 border border-gray-300 rounded-lg bg-white flex flex-col gap-2">

                                                <div className="text-[9px] font-bold uppercase text-[#1a365d] border-b border-gray-200 pb-1">
                                                    PRINCIPAL/ HEADTEACHER'S COMMENT
                                                </div>

                                                <div className="text-[10px] text-gray-900 leading-relaxed min-h-[36px]">

                                                    {resultData.principalComment?.comment || (
                                                        <span className="text-gray-300">
                                                            ....................................................
                                                        </span>
                                                    )}

                                                </div>

                                                <div className="flex flex-col items-end gap-0.5 mt-1">

                                                    <div className="w-24 h-px bg-black" />

                                                    <span className="text-[9px] font-bold uppercase text-gray-500">
                                                        Principal/Headteacher
                                                    </span>

                                                </div>

                                            </div>

                                        </div>

                                        {/* FOOTER */}

                                        <footer className="mt-3 pt-2 border-t-2 border-double border-[#1a365d]">

                                            <div className="grid grid-cols-2 gap-2 mb-2">

                                                <div className="flex flex-col gap-0.5">

                                                    <span className="text-[9px] font-semibold uppercase text-gray-500">
                                                        Term Begins:
                                                    </span>

                                                    <span className="text-xs font-bold text-gray-900">
                                                        {formatDate(resultData.term?.startDate)}
                                                    </span>

                                                </div>

                                                <div className="flex flex-col gap-0.5">

                                                    <span className="text-[9px] font-semibold uppercase text-gray-500">
                                                        Term Ends:
                                                    </span>

                                                    <span className="text-xs font-bold text-gray-900">
                                                        {formatDate(resultData.term?.endDate)}
                                                    </span>

                                                </div>

                                            </div>

                                            <div className="flex items-center justify-center gap-2 p-2 bg-[#1a365d] text-white rounded-lg mt-2">

                                                <span className="text-[10px] font-bold uppercase tracking-wide">
                                                    NEXT TERM RESUMPTION:
                                                </span>

                                                <span className="text-sm font-extrabold tracking-wide">
                                                    {formatDate(resultData.term?.nextTermBegins)}
                                                </span>

                                            </div>

                                            <div className="mt-3 text-center text-[9px] text-gray-500 flex flex-wrap justify-center gap-x-3 gap-y-1">

                                                <span>
                                                    Tel: {siteInfo?.phoneNumber || '01-234-5678'}
                                                </span>

                                                {siteInfo?.email && (
                                                    <span>
                                                        Email: {siteInfo.email}
                                                    </span>
                                                )}

                                                <span>
                                                    Web: {siteInfo?.website || 'www.fountainhills.com'}
                                                </span>

                                            </div>

                                        </footer>

                                    </div>

                                </div>

                            </div>

                        </Reveal>

                    </div>

                ) : (

                    /* RESULT CHECKER FORM */

                    <div className="flex justify-center">

                        <Reveal className="w-full max-w-md">

                            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">

                                <div className="bg-[#1a365d] px-8 pt-8 pb-6 text-center">

                                    <h2 className="text-2xl font-extrabold text-white tracking-tight">
                                        Result Checker
                                    </h2>

                                    <div className="w-16 h-1 bg-[#c9952b] mx-auto mt-4 rounded-full" />

                                </div>

                                <form
                                    className="p-8 space-y-6"
                                    onSubmit={handleCheckResult}
                                >

                                    {error && (

                                        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-medium">

                                            <span>⚠️</span>
                                            <span>{error}</span>

                                        </div>

                                    )}

                                    <div className="space-y-2">

                                        <label className="block text-sm font-bold text-gray-700">
                                            Admission Number
                                        </label>

                                        <input
                                            type="text"
                                            name="admissionNumber"
                                            value={formData.admissionNumber}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-[#1a365d] outline-none transition-all"
                                            placeholder="e.g. SCH001"
                                        />

                                    </div>

                                    <div className="space-y-2">

                                        <label className="block text-sm font-bold text-gray-700">
                                            Result PIN
                                        </label>

                                        <input
                                            type="text"
                                            name="pin"
                                            value={formData.pin}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a365d] focus:border-[#1a365d] outline-none transition-all"
                                            placeholder="Enter your 8-character PIN"
                                        />

                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full bg-[#c9952b] text-[#1a365d] font-extrabold py-3.5 rounded-lg hover:bg-[#f6e5a3] active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 shadow-md"
                                    >

                                        {loading ? (

                                            <span className="w-5 h-5 border-2 border-[#1a365d] border-t-transparent rounded-full animate-spin" />

                                        ) : (
                                            '🔍 View Result'
                                        )}

                                    </button>

                                </form>

                                <div className="bg-gray-50 px-8 py-4 text-center text-xs text-gray-500 border-t border-gray-100">

                                    <strong>Note:</strong> You have a maximum of <strong>5 views</strong> per PIN.

                                </div>

                            </div>

                        </Reveal>

                    </div>

                )}

            </div>

        </div>
    );
}
