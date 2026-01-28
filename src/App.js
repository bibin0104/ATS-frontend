import React, { useState, useEffect } from 'react';
import './App.css';
import EvaluationReport from './EvaluationReport';

function App() {
    const [evaluations, setEvaluations] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [activePage, setActivePage] = useState('PROCESS');
    const [activeTab, setActiveTab] = useState('BASIC');
    const [criteriaList, setCriteriaList] = useState([]);
    const [scoreInputs, setScoreInputs] = useState({});

    const [formData, setFormData] = useState({
        applicantName: '', docEvaluator: '', intEvaluator: '',
        phoneNumber: '', email: '', techStack: '', portfolioUrl: '', resumeContent: '',
        documentScore: 0, interviewScore: 0, averagePeerScore: 0.0, totalScore: 0,
        finalResult: 'HOLD', currentStage: '서류', comment: ''
    });

    const [peerReview, setPeerReview] = useState({ reviewerName: '', department: '', score: '', comment: '' });
    const [currentPeerReviews, setCurrentPeerReviews] = useState([]);
    const processStages = ["서류", "인터뷰", "최종점수"];
    const resultStages  = ["합격", "불합격", "보류"];

    const fetchEvaluations = () => {
        fetch('http://localhost:8080/evaluation/list')
            .then(res => res.ok ? res.json() : [])
            .then(data => setEvaluations(Array.isArray(data) ? data : []))
            .catch(err => setEvaluations([]));
    };

    useEffect(() => { fetchEvaluations(); }, []);

    const fetchCriteria = (stage) => {
        fetch(`http://localhost:8080/criteria/${stage}`)
            .then(res => res.json())
            .then(data => {
                setCriteriaList(data);
                const initial = {};
                data.forEach(c => initial[c.id] = 0);
                setScoreInputs(initial);
            });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const openCreateModal = () => {
        setEditingId(null);
        setActiveTab('BASIC');
        setFormData({
            applicantName: '', docEvaluator: '', intEvaluator: '',
            phoneNumber: '', email: '', techStack: '', portfolioUrl: '', resumeContent: '',
            documentScore: 0, interviewScore: 0, averagePeerScore: 0, totalScore: 0,
            finalResult: 'HOLD', currentStage: '서류', comment: ''
        });
        setScoreInputs({});
        setIsModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditingId(item.id);
        setActiveTab('BASIC');
        const savedComment = (item.comments && item.comments.length > 0) ? item.comments[0].content : "";

        setFormData({
            applicantName: item.applicantName,
            docEvaluator: item.docEvaluator || '',
            intEvaluator: item.intEvaluator || '',
            phoneNumber: item.phoneNumber || '',
            email: item.email || '',
            techStack: item.techStack || '',
            portfolioUrl: item.portfolioUrl || '',
            resumeContent: item.resumeContent || '',
            documentScore: item.documentScore || 0,
            interviewScore: item.interviewScore || 0,
            averagePeerScore: item.averagePeerScore || 0,
            totalScore: item.totalScore || 0,
            finalResult: item.finalResult,
            currentStage: item.currentStage,
            comment: savedComment,
            aiSummary: item.aiSummary
        });

        setCurrentPeerReviews(item.peerReviews || []);
        if(item.currentStage === '서류' || item.currentStage === '인터뷰') {
            fetchCriteria(item.currentStage);
        } else {
            setCriteriaList([]);
        }
        setIsModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const url = editingId ? `http://localhost:8080/evaluation/update/${editingId}` : 'http://localhost:8080/evaluation/create';
        const method = editingId ? 'PUT' : 'POST';

        fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        })
            .then(res => res.text())
            .then(() => {
                alert("저장되었습니다.");
                if(!editingId) setIsModalOpen(false);
                fetchEvaluations();
            });
    };

    const handleSaveDetails = () => {
        const details = Object.entries(scoreInputs).map(([id, score]) => ({ criteriaId: id, score: parseInt(score) || 0 }));
        if(details.reduce((acc, cur) => acc + cur.score, 0) > 20) { alert("20점을 넘을 수 없습니다."); return; }

        fetch(`http://localhost:8080/evaluation/${editingId}/score-details`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ details: details })
        }).then(res => res.text()).then(msg => { alert(msg); fetchEvaluations(); });
    };

    const handleSavePeerReview = () => {
        if(!peerReview.reviewerName || !peerReview.score) { alert("필수 입력 누락"); return; }

        fetch(`http://localhost:8080/evaluation/${editingId}/peer-review`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reviewerName: peerReview.reviewerName, department: peerReview.department, score: parseInt(peerReview.score), comment: peerReview.comment })
        })
            .then(res => {
                if(!res.ok) throw new Error("서버 에러");
                return res.text();
            })
            .then(msg => {
                alert(msg);
                setPeerReview({ reviewerName: '', department: '', score: '', comment: '' });
                fetchEvaluations();
                const newReview = {
                    reviewerName: peerReview.reviewerName,
                    department: peerReview.department,
                    score: parseInt(peerReview.score),
                    comment: peerReview.comment
                };
                setCurrentPeerReviews([...currentPeerReviews, newReview]);
            })
            .catch(() => alert("평가 등록 실패!"));
    };

    const handlePassToInterview = () => {
        if(!formData.docEvaluator.trim()) { alert("⚠ 서류 담당자 이름을 입력해주세요."); return; }
        if(!window.confirm("서류 합격 처리하시겠습니까?")) return;
        updateAndClose({ ...formData, currentStage: '인터뷰' });
    };

    const handleFinalDecision = (result) => {
        if(formData.currentStage === '인터뷰' || formData.currentStage === '최종점수') {
            if(!formData.intEvaluator.trim()) { alert("⚠ 면접 담당자 이름을 입력해주세요."); return; }
        }
        if(!window.confirm(`정말 [${result}] 처리하시겠습니까?`)) return;
        const stageName = result === 'PASS' ? '합격' : (result === 'FAIL' ? '불합격' : '보류');
        updateAndClose({ ...formData, finalResult: result, currentStage: stageName });
    };

    const handleDelete = () => {
        if (!window.confirm("정말 삭제(불합격) 하시겠습니까?")) return;
        fetch(`http://localhost:8080/evaluation/delete/${editingId}`, { method: 'DELETE' })
            .then(() => { alert("삭제되었습니다."); setIsModalOpen(false); fetchEvaluations(); });
    };

    const updateAndClose = (data) => {
        fetch(`http://localhost:8080/evaluation/update/${editingId}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        }).then(() => { alert("처리되었습니다."); setIsModalOpen(false); fetchEvaluations(); });
    };

    const filteredEvaluations = Array.isArray(evaluations) ? evaluations.filter(item => {
        if (searchTerm === "") return true;
        return item.applicantName.includes(searchTerm);
    }) : [];

    const isFinalStage = ['합격', '불합격', '보류'].includes(formData.currentStage);

    // [수정] 읽기 전용 스타일 (회색 배경)
    const readOnlyStyle = { backgroundColor: '#f9f9f9', color: '#666', cursor: 'not-allowed' };

    return (
        <div className="layout">
            <nav className="sidebar">
                <div className="logo-area">채용 솔루션</div>
                <button className="sidebar-btn" onClick={openCreateModal}>+ 지원자 등록</button>
                <div className={`menu-item ${activePage==='PROCESS'?'active':''}`} onClick={()=>setActivePage('PROCESS')}>채용 진행 현황</div>
                <div className={`menu-item ${activePage==='RESULT'?'active':''}`} onClick={()=>setActivePage('RESULT')}>최종 결과 확인</div>
            </nav>

            <main className="main-content">
                <header className="header">
                    <h3>{activePage==='PROCESS'?'2026 채용 진행 현황':'최종 합격/불합격 결과'}</h3>
                    <input type="text" className="search-input" placeholder="이름 검색..." value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} />
                </header>

                <div className="board-area">
                    {(activePage==='PROCESS'?processStages:resultStages).map(stage => (
                        <div key={stage} className="column">
                            <div className="column-header"><span>{stage}</span></div>
                            {filteredEvaluations.filter(e=>e.currentStage===stage).map(item => (
                                <div key={item.id} className={`card ${item.finalResult}`} onClick={()=>openEditModal(item)}>
                                    <div className="card-name">{item.applicantName}</div>
                                    <div className="card-detail">
                                        {stage === '서류' ? (item.docEvaluator ? `담당: ${item.docEvaluator}` : <span style={{color:'red'}}>담당자 미배정</span>) :
                                            stage === '인터뷰' || stage === '최종점수' ? (item.intEvaluator ? `면접관: ${item.intEvaluator}` : <span style={{color:'red'}}>면접관 미배정</span>) :
                                                `총점: ${item.totalScore}`}
                                    </div>
                                    <div className="card-score">
                                        {stage==='서류' && `서류: ${item.documentScore}점`}
                                        {(stage==='인터뷰' || stage==='최종점수') && `면접: ${item.interviewScore}점`}
                                        {(activePage==='RESULT') && `총점: ${item.totalScore}점`}
                                    </div>
                                    {activePage === 'RESULT' && item.finalResult === 'HOLD' && (
                                        <div style={{marginTop:'10px', display:'flex', gap:'5px'}}>
                                            <button className="btn-primary" style={{fontSize:'0.8rem', padding:'2px 5px'}} onClick={(e)=>{e.stopPropagation(); openEditModal(item);}}>결과 변경</button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </main>

            {isModalOpen && (
                <div className="modal-overlay" onClick={()=>setIsModalOpen(false)}>
                    <div className="modal-content" onClick={e=>e.stopPropagation()} style={{width:'700px'}}>
                        <div className="modal-header">
                            <span>{formData.applicantName} ({formData.currentStage})</span>
                            <span onClick={()=>setIsModalOpen(false)} style={{cursor:'pointer', marginLeft:'auto'}}>✕</span>
                        </div>

                        <div className="tab-menu">
                            <button className={`tab-btn ${activeTab==='BASIC'?'active':''}`} onClick={()=>setActiveTab('BASIC')}>기본 정보</button>
                            {editingId && (formData.currentStage==='서류'||formData.currentStage==='인터뷰') && <button className={`tab-btn ${activeTab==='DETAIL'?'active':''}`} onClick={()=>setActiveTab('DETAIL')}>상세 채점</button>}
                            {editingId && formData.currentStage === '인터뷰' && <button className={`tab-btn ${activeTab==='STATUS'?'active':''}`} onClick={()=>setActiveTab('STATUS')}>평가 현황</button>}
                            {editingId && (formData.currentStage==='최종점수' || isFinalStage) && <button className={`tab-btn ${activeTab==='FINAL_REVIEW'?'active':''}`} onClick={()=>setActiveTab('FINAL_REVIEW')}>최종 평가</button>}
                        </div>

                        {activeTab === 'BASIC' && (
                            <form onSubmit={handleSubmit}>
                                <div className="row">
                                    <div className="form-group flex-1">
                                        <label>지원자 이름</label>
                                        {/* [수정] 지원자 정보는 ID가 있으면(=기존데이터) 수정 불가 */}
                                        <input
                                            type="text" name="applicantName" value={formData.applicantName} onChange={handleChange} required className="peer-input"
                                            readOnly={!!editingId}
                                            style={editingId ? readOnlyStyle : {}}
                                        />
                                    </div>

                                    <div className="form-group flex-1">
                                        <label style={{color: formData.docEvaluator ? 'black' : 'red'}}>서류 담당자 {formData.docEvaluator ? '✅' : '(필수)'}</label>
                                        <input
                                            type="text" name="docEvaluator" value={formData.docEvaluator} onChange={handleChange}
                                            className="peer-input" placeholder="이름을 입력하세요"
                                            readOnly={formData.currentStage !== '서류' && editingId}
                                            style={{backgroundColor: formData.currentStage !== '서류' && editingId ? '#f0f0f0' : 'white'}}
                                        />
                                    </div>

                                    {formData.currentStage !== '서류' && (
                                        <div className="form-group flex-1">
                                            <label style={{color: formData.intEvaluator ? 'black' : 'red'}}>면접 담당자 {formData.intEvaluator ? '✅' : '(필수)'}</label>
                                            <input
                                                type="text" name="intEvaluator" value={formData.intEvaluator} onChange={handleChange}
                                                className="peer-input" placeholder="면접관 이름"
                                                readOnly={isFinalStage}
                                                style={{backgroundColor: isFinalStage ? '#f0f0f0' : 'white'}}
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* [수정] 연락처, 이메일, 기술스택, 포트폴리오, 자소서 모두 수정 불가 처리 */}
                                <div className="row">
                                    <div className="form-group flex-1">
                                        <label>연락처</label>
                                        <input type="text" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} className="peer-input" readOnly={!!editingId} style={editingId ? readOnlyStyle : {}} />
                                    </div>
                                    <div className="form-group flex-1">
                                        <label>이메일</label>
                                        <input type="text" name="email" value={formData.email} onChange={handleChange} className="peer-input" readOnly={!!editingId} style={editingId ? readOnlyStyle : {}} />
                                    </div>
                                </div>
                                <div className="row">
                                    <div className="form-group flex-1">
                                        <label>기술 스택</label>
                                        <input type="text" name="techStack" value={formData.techStack} onChange={handleChange} className="peer-input" readOnly={!!editingId} style={editingId ? readOnlyStyle : {}} />
                                    </div>
                                    <div className="form-group flex-1">
                                        <label>포트폴리오 URL</label>
                                        <input type="text" name="portfolioUrl" value={formData.portfolioUrl} onChange={handleChange} className="peer-input" readOnly={!!editingId} style={editingId ? readOnlyStyle : {}} />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>자기소개서</label>
                                    <textarea name="resumeContent" value={formData.resumeContent} onChange={handleChange} rows="5" className="peer-textarea" readOnly={!!editingId} style={editingId ? readOnlyStyle : {}}></textarea>
                                </div>

                                {/* 관리자 메모는 여전히 수정 가능해야 함 */}
                                {editingId && (
                                    <div className="form-group" style={{marginTop:'20px', borderTop:'1px dashed #ddd', paddingTop:'15px'}}>
                                        <label>관리자 메모 (수정 가능)</label>
                                        <input type="text" name="comment" value={formData.comment} onChange={handleChange} className="peer-input" placeholder="평가자용 메모입니다" />
                                    </div>
                                )}

                                <div className="info-box">
                                    <p style={{marginBottom:'10px', fontWeight:'bold'}}>점수 집계</p>
                                    <div style={{display:'flex', justifyContent:'space-between', borderBottom:'1px solid #eee'}}>
                                        <span>서류: {formData.documentScore} / 20</span>
                                        <span>면접: {formData.interviewScore} / 20</span>
                                        <span>동료평균: {formData.averagePeerScore} / 10</span>
                                    </div>
                                    <div style={{textAlign:'right', fontSize:'1.4rem', color:'#0052cc', fontWeight:'bold', marginTop:'10px'}}>총점: {formData.totalScore} 점</div>
                                </div>

                                <div className="btn-group">
                                    {editingId && formData.currentStage === '서류' && (
                                        <>
                                            <button type="button" className="btn-delete" onClick={handleDelete}>불합격 (삭제)</button>
                                            <div className="right-btns">
                                                <button type="submit" className="btn-primary" style={{marginRight:'10px'}}>저장</button>
                                                <button type="button" className="btn-success" onClick={handlePassToInterview}>합격 (인터뷰 이동)</button>
                                            </div>
                                        </>
                                    )}

                                    {editingId && formData.currentStage === '인터뷰' && (
                                        <div className="right-btns" style={{marginLeft:'auto'}}>
                                            <button type="submit" className="btn-primary" style={{marginRight:'10px'}}>저장</button>
                                            <button type="button" className="btn-purple" onClick={()=>updateAndClose({...formData, currentStage:'최종점수'})}>최종 점수 집계</button>
                                        </div>
                                    )}

                                    {editingId && (formData.currentStage === '최종점수' || (isFinalStage && formData.finalResult === 'HOLD')) && (
                                        <>
                                            <button type="button" className="btn-warning" onClick={()=>handleFinalDecision('HOLD')}>보류</button>
                                            <div className="right-btns" style={{marginLeft:'auto', display:'flex', gap:'10px'}}>
                                                <button type="button" className="btn-danger" onClick={()=>handleFinalDecision('FAIL')}>불합격</button>
                                                <button type="button" className="btn-success" onClick={()=>handleFinalDecision('PASS')}>최종 합격</button>
                                            </div>
                                        </>
                                    )}

                                    {!editingId && <button type="submit" className="btn-primary" style={{marginLeft:'auto'}}>등록하기</button>}
                                </div>
                            </form>
                        )}

                        {/* 나머지 탭 내용은 동일 */}
                        {activeTab === 'DETAIL' && (
                            <div>
                                <h4>{formData.currentStage} 상세 평가</h4>
                                <div className="detail-list">{criteriaList.map(c => (<div key={c.id} className="detail-item"><label className="detail-name">{c.name}</label><div className="detail-input-group"><input type="number" className="detail-input" max="5" value={scoreInputs[c.id] || 0} onChange={e => setScoreInputs({...scoreInputs, [c.id]: parseInt(e.target.value) || 0})} /><span className="detail-max-score">/ 5점</span></div></div>))}</div>
                                <div className="right-align" style={{marginTop:'20px'}}><button type="button" className="btn-primary" onClick={handleSaveDetails}>점수 저장</button></div>
                            </div>
                        )}

                        {activeTab === 'STATUS' && (
                            <div>
                                <h4>동료 면접관 평가 현황</h4>
                                <div className="peer-form-box">
                                    <div className="peer-input-row"><input type="text" placeholder="작성자" className="peer-input" value={peerReview.reviewerName} onChange={e=>setPeerReview({...peerReview, reviewerName:e.target.value})} /><input type="text" placeholder="부서" className="peer-input" value={peerReview.department} onChange={e=>setPeerReview({...peerReview, department:e.target.value})} /><input type="number" placeholder="점수" className="peer-input peer-score-input" max="10" value={peerReview.score} onChange={e=>setPeerReview({...peerReview, score:e.target.value})} /></div>
                                    <textarea placeholder="내용" rows="3" className="peer-textarea" value={peerReview.comment} onChange={e=>setPeerReview({...peerReview, comment:e.target.value})} /><button type="button" className="btn-primary" style={{marginTop:'15px', width:'100%'}} onClick={handleSavePeerReview}>평가 등록</button>
                                </div>
                                <div className="peer-list-area">{currentPeerReviews.length===0?<div className="no-data-msg">없음</div>:currentPeerReviews.map((review, idx)=>(<div key={idx} className="peer-card"><div className="peer-header"><div className="peer-info">{review.reviewerName}</div><span className="peer-score-badge">{review.score}점</span></div><div className="peer-content">{review.comment}</div></div>))}</div>
                            </div>
                        )}

                        {activeTab === 'FINAL_REVIEW' && (
                            <div>
                                <EvaluationReport
                                    evaluationId={editingId}
                                    existingReport={formData.aiSummary}
                                    onAnalysisComplete={fetchEvaluations} // 분석 끝나면 목록 새로고침
                                />
                                {/* ▲▲▲ [끝] ▲▲▲ */}

                                <h5 style={{marginTop:'30px', fontSize:'1.1rem'}}>동료 면접관 코멘트 모음</h5>
                                <div className="peer-list-area" style={{marginTop:'15px'}}>
                                    {currentPeerReviews.length === 0 ? <div className="no-data-msg">기록된 동료 평가가 없습니다.</div> :
                                        currentPeerReviews.map((review, idx) => (
                                            <div key={idx} className="peer-card" style={{borderLeft:'5px solid #0052cc'}}>
                                                <div className="peer-header">
                                                    <div className="peer-info">{review.reviewerName} <span className="peer-dept">({review.department})</span></div>
                                                    <span className="peer-score-badge">{review.score}점</span>
                                                </div>
                                                <div className="peer-content">"{review.comment}"</div>
                                            </div>
                                        ))
                                    }
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default App;