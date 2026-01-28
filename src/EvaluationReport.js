import React, { useState } from "react";

const styles = {
    reportBox: {
        marginTop: "20px",
        padding: "20px",
        backgroundColor: "#f1f3f5", // 기존 앱 분위기에 맞춘 회색
        borderRadius: "8px",
        border: "1px solid #dee2e6",
        whiteSpace: "pre-wrap", // ★ 줄바꿈 핵심
        lineHeight: "1.6",
        color: "#333",
        fontSize: "1rem",
        fontFamily: "'Noto Sans KR', sans-serif",
    },
    button: {
        width: "100%",
        padding: "15px",
        backgroundColor: "#6f42c1", // 보라색 (기존 앱의 '집계' 버튼 색상과 통일)
        color: "white",
        border: "none",
        borderRadius: "8px",
        fontSize: "1rem",
        fontWeight: "bold",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
    },
    loadingText: {
        color: "#666",
        textAlign: "center",
        padding: "20px",
        fontWeight: "bold",
    }
};

// props로 evaluationId(지원자 번호)와 existingReport(이미 저장된 내용)를 받습니다.
const EvaluationReport = ({ evaluationId, existingReport, onAnalysisComplete }) => {
    const [loading, setLoading] = useState(false);
    const [report, setReport] = useState(existingReport || null);

    const handleAnalysis = async () => {
        if (!evaluationId) return;
        setLoading(true);

        try {
            // 5분 타임아웃이 설정된 백엔드 호출
            const response = await fetch(`http://localhost:8080/evaluation/${evaluationId}/finalize`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
            });

            if (response.ok) {
                const data = await response.json();
                setReport(data.aiSummary); // 결과 화면에 표시
                if (onAnalysisComplete) onAnalysisComplete(); // 부모에게 "완료됐다"고 알림 (목록 갱신용)
            } else {
                alert("분석 요청 실패! 서버 로그를 확인하세요.");
            }
        } catch (error) {
            console.error("에러:", error);
            alert("AI 서버 연결 실패");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ marginTop: "0", paddingTop: "0" }}>
            <h5 style={{ fontSize: "1.1rem", marginBottom: "15px" }}>AI 분석 리포트</h5>

            {/* 1. 리포트가 없고 로딩도 안 할 때 -> 분석 버튼 표시 */}
            {!report && !loading && (
                <button style={styles.button} onClick={handleAnalysis}>
                    ✨ AI 분석 실행 (Llama3)
                </button>
            )}

            {/* 2. 로딩 중일 때 */}
            {loading && (
                <div style={styles.loadingText}>
                    ⏳ AI가 서류와 면접 기록을 분석 중입니다... <br/>(약 1~2분 소요)
                </div>
            )}

            {/* 3. 결과가 있을 때 */}
            {report && (
                <div>
                    <div style={styles.reportBox}>{report}</div>
                    <div style={{textAlign:'right', fontSize:'0.8rem', color:'#888', marginTop:'5px'}}>
                        * Llama3 생성 결과
                    </div>
                    {/* 다시 분석하고 싶을 때를 위해 작게 버튼 추가 */}
                    {!loading && (
                        <button
                            onClick={handleAnalysis}
                            style={{...styles.button, backgroundColor: "#eee", color: "#555", marginTop:"10px", padding:"8px", fontSize:"0.9rem"}}
                        >
                            🔄 다시 분석하기
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default EvaluationReport;