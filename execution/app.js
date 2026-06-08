// 럭셔리 모임 정산 대시보드 상태 관리 (수족관 및 OCR 각출 연동 v2.6)
const initialLedgerDb = {
  club_info: {
    name: "좋은친구들",
    next_gathering: "동탄 모임까지 D-5",
    balance: 3615085, // 통장 최종 잔액 반영
    kakao_chat_link: "https://open.kakao.com/o/gGoodFriends",
    admin_pin: "1234", // 총무 전용 기본 보안 비밀번호
    meeting_summary: ""
  },
  members: [
    { id: "mem_1", name: "김찬기", role: "elder", isPaid: true, amount: 570000, avatar: "👴", paidAt: "2026. 04. 07." },
    { id: "mem_2", name: "김현수", role: "adult", isPaid: false, amount: 60000, avatar: "👨" },
    { id: "mem_3", name: "김진원", role: "adult", isPaid: false, amount: 60000, avatar: "👨" },
    { id: "mem_4", name: "송평구", role: "elder", isPaid: true, amount: 300000, avatar: "👴", paidAt: "2026. 04. 03." },
    { id: "mem_5", name: "정명희", role: "elder", isPaid: true, amount: 60000, avatar: "👵", paidAt: "2026. 04. 04." },
    { id: "mem_6", name: "장종문", role: "guest", isPaid: false, amount: 60000, avatar: "🧔" },
    { id: "mem_7", name: "유필선", role: "adult", isPaid: true, amount: 20000, avatar: "👩", paidAt: "2026. 04. 06." },
    { id: "mem_8", name: "문판균", role: "adult", isPaid: true, amount: 60000, avatar: "👨", paidAt: "2026. 04. 03." },
    { id: "mem_9", name: "김우식", role: "guest", isPaid: false, amount: 60000, avatar: "🧔" }
  ],
  ai_settings: {
    mode: "안실장"
  }
};

// ==========================================
// Firebase SDK 초기화 및 백업 세팅
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyAMm0pBywbUBvcPkf7251Yp2-VUKjdGeaE",
  authDomain: "awkward-shy-ai-1234.firebaseapp.com",
  projectId: "awkward-shy-ai-1234",
  storageBucket: "awkward-shy-ai-1234.firebasestorage.app",
  messagingSenderId: "280770849964",
  appId: "1:280770849964:web:fe28a36c6863f859414309"
};

let db = null;
let isFirebaseEnabled = false;

try {
  if (typeof firebase !== 'undefined' && firebaseConfig.apiKey !== "YOUR_API_KEY_HERE") {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    isFirebaseEnabled = true;
    console.log("Firebase Firestore 연동 완료!");
  } else {
    console.log("Firebase API 키가 설정되지 않았습니다. 로컬 저장소 백업 모드로 실행됩니다.");
  }
} catch (e) {
  console.warn("Firebase 로딩 중 예외 발생 (로컬 오프라인 모드):", e);
}

// 공용 토스트 출력 함수
function showToast(message) {
  const toast = document.getElementById("toast-container");
  if (toast) {
    toast.textContent = message;
    toast.classList.add("show");
    setTimeout(() => {
      toast.classList.remove("show");
    }, 2500);
  }
}

class ClubState {
  constructor() {
    this.storageKey = "good_friends_ledger_data_v8";
    this.data = this.load();
  }

  load() {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) {
      localStorage.setItem(this.storageKey, JSON.stringify(initialLedgerDb));
      return initialLedgerDb;
    }
    return JSON.parse(raw);
  }

  save() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.data));
  }

  // 이체 입금 로그 분석 로직
  parseRawLog(text) {
    const cleanText = text.trim();
    if (!cleanText) return false;

    let recognized = false;
    let targetMember = null;

    this.data.members.forEach(member => {
      const shortName = member.name.length === 3 ? member.name.substring(1) : member.name;
      if (cleanText.includes(member.name) || cleanText.includes(shortName)) {
        targetMember = member;
      }
    });

    if (targetMember && !targetMember.isPaid) {
      targetMember.isPaid = true;
      // 현재 날짜 기준으로 입금일 기록
      targetMember.paidAt = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });
      this.data.club_info.balance += targetMember.amount;
      recognized = true;
      this.save();
    }

    return { recognized, member: targetMember };
  }

  // AI 정산 브리핑 문구 동적 생성
  generateAIBriefing() {
    let briefing = `━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    briefing += `✨ [안실장의 카카오톡 멤버 밀착 케어 리포트]\n`;
    briefing += `━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
    
    if (this.data.club_info.meeting_summary) {
      briefing += `📌 안실장의 대화 핵심 요약:\n  ${this.data.club_info.meeting_summary.replace(/\n/g, '\n  ')}\n\n`;
    }

    // 카톡방 멤버 라이프 패턴 분석 보고서 추가 (풍부한 데이터 제공)
    if (this.data.club_info.member_insights && this.data.club_info.member_insights.length > 0) {
      briefing += `👥 [멤버별 근황 및 안실장의 세심한 코멘트]\n`;
      this.data.club_info.member_insights.forEach(ins => {
        briefing += `  ${ins.avatar} ${ins.name} (${ins.emoji} ${ins.title})\n`;
        briefing += `     └─> ${ins.desc.replace(/\n/g, '\n         ')}\n`;
      });
      briefing += `\n`;
    } else {
      briefing += `👥 [멤버별 근황]\n`;
      briefing += `  아직 수집된 카카오톡 대화가 없습니다. 대화를 분석하면 안실장의 따뜻한 관리 코멘트가 제공됩니다!\n\n`;
    }

    briefing += `💡 [안실장의 모임 활성화 제안]\n`;
    briefing += `  - 바쁘고 지친 멤버들이 많으니 다음 모임은 보양식 위주로 메뉴를 정해보면 어떨까요?\n`;
    briefing += `  - 최근 대화 참여가 저조한 멤버들에게 가벼운 안부 인사나 개인톡으로 따뜻한 관심을 표현해주세요.\n`;
    briefing += `  - 모임 전까지 활력을 잃지 않도록 다같이 웃을 수 있는 재미있는 추억 사진을 한 장씩 공유해보는 건 어떨까요?\n\n`;

    briefing += `💬 안실장의 따뜻한 한마디:\n`;
    const aiComment = "회원님들 모두 바쁜 일상 속에서 고생이 많으십니다. 모임 날 즐거운 마음으로 뵐 수 있도록 항상 건강 유의하시고, 좋은 친구들 모임이 삶의 활력소가 되길 바랍니다. 화이팅입니다!";
    briefing += `  "${aiComment}"\n\n`;
    briefing += `━━━━━━━━━━━━━━━━━━━━━━━━━━`;

    return briefing;
  }

  // 회비 납부율 계산
  getCollectionRate() {
    const total = this.data.members.length;
    const paid = this.data.members.filter(m => m.isPaid).length;
    return total > 0 ? Math.round((paid / total) * 100) : 100;
  }

  // 영수증 입력 시 인원수 대비 자동 N분의 1 정산 처리 및 자동 저장
  calculateSplit(excludedIds) {
    const totalMembers = this.data.members.length;
    const totalBill = 400000; // 1차 30만 + 2차 10만 = 40만 원

    // 균등 N분의 1 분배 계산
    const splitAmount = Math.round(totalBill / totalMembers);

    // 각 멤버별 금액 갱신 및 자동 저장
    this.data.members.forEach(m => {
      const prevPaid = m.isPaid;
      const oldAmount = m.amount;
      m.amount = splitAmount;
      
      // 납부된 상태라면 총 잔액 편차 실시간 조절
      if (prevPaid) {
        this.data.club_info.balance += (splitAmount - oldAmount);
      }
    });

    this.save();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const state = new ClubState();
  const excludedList = ["mem_1", "mem_6", "mem_9"]; // 칩 연동용 기본 리스트 유지

  const countdownText = document.getElementById("countdown-text");
  const balanceText = document.getElementById("balance-text");
  const memberGrid = document.getElementById("member-grid");
  const aiResponsePreview = document.getElementById("ai-response-preview");
  const btnBriefing = document.getElementById("btn-briefing");

  // 수족관 제어 DOM
  const aquariumSpace = document.getElementById("aquarium-space");

  // OCR 제어 DOM
  const btnOcrTrigger = document.getElementById("btn-ocr-trigger");
  const ocrFileInput = document.getElementById("ocr-file-input");
  const ocrResultBox = document.getElementById("ocr-result-box");
  const excludeChipsContainer = document.getElementById("exclude-chips");
  const ocrCalculatedSummary = document.getElementById("ocr-calculated-summary");

  // 모달 제어 DOM
  const kakaoShareModal = document.getElementById("kakao-share-modal");
  const modalProgressPercent = document.getElementById("modal-progress-percent");
  const modalProgressFill = document.getElementById("modal-progress-fill");
  const btnModalOpenKakao = document.getElementById("btn-modal-open-kakao");
  const btnModalClose = document.getElementById("btn-modal-close");

  // 모임 일정 수정 인라인 DOM
  const gatherInfoContainer = document.getElementById("gather-info-container");
  const gatheringInput = document.getElementById("gathering-input");

  // 개인별 상세 정산 모달 DOM
  const memberDetailModal = document.getElementById("member-detail-modal");
  const mdAvatar = document.getElementById("md-avatar");
  const mdName = document.getElementById("md-name");
  const mdRole = document.getElementById("md-role");
  const mdFirstBill = document.getElementById("md-first-bill");
  const mdSecondBill = document.getElementById("md-second-bill");
  const mdTotalBill = document.getElementById("md-total-bill");
  const mdStatusBadge = document.getElementById("md-status-badge");
  const btnTogglePaidManual = document.getElementById("btn-toggle-paid-manual");
  const btnCloseMemberModal = document.getElementById("btn-close-member-modal");
  const btnMemberModalRemind = document.getElementById("btn-member-modal-remind");

  let currentSelectedMemberId = null;

  // ==========================================
  // [1] 회비 수족관 물방울 렌더러 (Fluid Bubble Renderer)
  // ==========================================
  function renderAquarium() {
    const bubbles = aquariumSpace.querySelectorAll(".aquarium-bubble");
    bubbles.forEach(b => b.remove());

    const spaceWidth = aquariumSpace.clientWidth || 340;

    state.data.members.forEach((member, index) => {
      const bubble = document.createElement("div");
      
      // 납부 여부에 따라 클래스 분기 (완납: bubble-paid, 미납: bubble-pending)
      bubble.className = `aquarium-bubble ${member.isPaid ? 'bubble-paid' : 'bubble-pending'}`;
      bubble.id = `bubble-${member.id}`;

      bubble.innerHTML = `
        <span class="bubble-name">${member.name}</span>
        <span class="bubble-status">${member.isPaid ? '완료' : '대기'}</span>
      `;

      // 겹치지 않도록 가로로 고르게 배치
      const randomLeft = 8 + (index * (spaceWidth - 52) / state.data.members.length);
      
      // 완납자(빨간색)는 위쪽(15px~60px)에 둥둥 뜨고, 미납자(파란색)는 아래쪽(110px~140px)에 가라앉음
      let randomTop;
      if (member.isPaid) {
        randomTop = 15 + Math.random() * 45;
      } else {
        randomTop = 110 + Math.random() * 30;
      }

      bubble.style.left = `${randomLeft}px`;
      bubble.style.top = `${randomTop}px`;
      bubble.style.animationDelay = `${index * 0.4}s`;

      // 클릭 시 세부 회비 납부 현황 모달 팝업 연동
      bubble.addEventListener("click", () => {
        openMemberDetailModal(member.id);
      });

      aquariumSpace.appendChild(bubble);
    });
  }

  function toggleMemberPaid(id) {
    const member = state.data.members.find(m => m.id === id);
    if (member) {
      if (!member.isPaid) {
        member.isPaid = true;
        member.paidAt = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });
        state.data.club_info.balance += member.amount;
      } else {
        member.isPaid = false;
        delete member.paidAt;
        state.data.club_info.balance -= member.amount;
      }
      state.save();
      renderDashboard();
    }
  }

  // ==========================================
  // [2] 영수증 OCR 시뮬레이터 및 차등정산 칩 제어
  // ==========================================
  btnOcrTrigger.addEventListener("click", () => {
    ocrFileInput.click();
  });

  ocrFileInput.addEventListener("change", () => {
    const file = ocrFileInput.files[0];
    if (file) {
      const originalLabel = btnOcrTrigger.querySelector(".upload-label").textContent;
      btnOcrTrigger.querySelector(".upload-label").textContent = "파일 분석 중...";
      btnOcrTrigger.style.borderColor = "var(--cyber-pink)";

      // 파일 텍스트 추출 시뮬레이터 (텍스트 파일은 실제 읽기, 이미지는 더미 텍스트)
      if (file.type.startsWith("text/")) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setTimeout(() => processOCRResult(e.target.result, file.name, originalLabel), 1000);
        };
        reader.readAsText(file);
      } else {
        setTimeout(() => {
          // 이미지일 경우 파일명이나 임의의 더미 텍스트를 부여 (테스트용)
          let mockText = "";
          const lowerName = file.name.toLowerCase();
          if (lowerName.includes("통장") || lowerName.includes("납부") || lowerName.includes("잔고") || lowerName.includes("잔액") || lowerName.includes("내역") || lowerName.includes("statement")) {
            mockText = `
              최종 잔액: 3,850,000원
              2026-06-08 EB 유필선 20,000
              2026-06-08 SB 문판균 60,000
              2026-06-09 SB 김현수 60,000
              2026-06-09 SB 김진원 60,000
            `;
          } else {
            mockText = "수원 갈비 영수증 360,000원\n일시: 2026-06-09\n합계: 360,000";
          }
          processOCRResult(mockText, file.name, originalLabel);
        }, 1500);
      }
    }
  });

  function processOCRResult(text, fileName, originalLabel) {
    btnOcrTrigger.querySelector(".upload-label").textContent = originalLabel;
    btnOcrTrigger.style.borderColor = "";
    ocrResultBox.classList.remove("hidden");

    // 1. 문서 타입 판별 (영수증 vs 회비납부/통장내역)
    const isReceipt = detectIfReceipt(text, fileName);

    if (isReceipt) {
      // 영수증 처리: N분의 1 각출 정산
      processReceiptSettlement(text, fileName);
    } else {
      // 영수증 외: 회비납부현황 및 통장잔고 연동
      processFinanceLog(text, fileName);
    }
  }

  // 영수증 여부 판정 헬퍼
  function detectIfReceipt(text, fileName) {
    const lowerFn = fileName.toLowerCase();
    const receiptKeywords = /영수증|bill|receipt|식당|마트|갈비|카페|결제|승인번호|가맹점|부가세|합계|일시/;
    const financeKeywords = /통장|잔고|잔액|잔금|납부|이체|입금|송금|거래내역|현황|statement/;

    // 파일명이나 텍스트에 영수증 키워드가 있고 금융 키워드가 없으면 영수증
    if (receiptKeywords.test(lowerFn) || receiptKeywords.test(text)) {
      if (!financeKeywords.test(text)) {
        return true;
      }
    }
    // 금융 키워드가 뚜렷하게 존재하면 금융 내역으로 판단
    if (financeKeywords.test(text) || financeKeywords.test(lowerFn)) {
      return false;
    }
    return true; // 기본값
  }

  // [각출 정산] 지출 영수증 처리
  function processReceiptSettlement(text, fileName) {
    let amount = 360000; // 기본 영수증 금액
    
    // 텍스트에서 금액 추출 시도 (예: 360,000원 -> 360000)
    const amountMatch = text.replace(/,/g, '').match(/(\d+)\s*원/);
    if (amountMatch) {
      const parsedAmount = parseInt(amountMatch[1], 10);
      if (parsedAmount > 1000) amount = parsedAmount;
    } else {
      const numbers = text.replace(/,/g, '').match(/\d{5,8}/g);
      if (numbers) {
        amount = Math.max(...numbers.map(Number));
      }
    }

    state.calculateSplit([]); // 균등분배 상태 셋업
    
    const totalCount = state.data.members.length;
    const splitAmount = Math.round(amount / totalCount);
    
    // 각 멤버별 청구액 갱신 및 자동 저장
    state.data.members.forEach(m => {
      m.amount = splitAmount;
      m.isPaid = false; // 새로운 각출이므로 미납 상태로 초기화
      delete m.paidAt;
    });
    
    state.save();

    ocrCalculatedSummary.innerHTML = `
      • 🧾 <strong>영수증 파일 분석 완료</strong> (파일명: ${fileName})<br>
      • 총 지출 경비: <strong>₩${amount.toLocaleString()}</strong><br>
      • 대상 인원: <strong>${totalCount}명</strong> (전원 균등 각출)<br>
      👉 <strong>개별 각출금액:</strong> 인당 <strong>₩${splitAmount.toLocaleString()}</strong><br>
      💡 <em>각출 금액이 멤버 정보 및 대시보드에 즉시 반영되었습니다.</em>
    `;

    renderDashboard();
    showToast(`영수증 분석 완료! 인당 ₩${splitAmount.toLocaleString()}원 각출 정산이 시작되었습니다.`);
    
    saveReceiptToDatabase({
      fileName,
      type: "expense_receipt",
      totalAmount: amount,
      splitAmount: splitAmount,
      timestamp: new Date().toISOString()
    });
  }

  // [입금 및 잔고 연동] 회비납부/통장내역 처리
  function processFinanceLog(text, fileName) {
    let recognizedCount = 0;
    const recognizedNames = [];
    let balanceUpdated = false;
    let newBalanceVal = null;

    // 1. 통장 잔고/잔액 업데이트 감지 (예: 잔액: 3,850,000원 -> 3850000)
    const balanceMatch = text.replace(/,/g, '').match(/(?:잔액|잔고|잔금|최종잔액)\s*:?\s*(\d+)/);
    if (balanceMatch) {
      const parsedBalance = parseInt(balanceMatch[1], 10);
      if (parsedBalance >= 0) {
        state.data.club_info.balance = parsedBalance;
        newBalanceVal = parsedBalance;
        balanceUpdated = true;
      }
    }

    // 2. 개별 회원 납부 상태 및 금액 동기화
    state.data.members.forEach(m => {
      const shortName = m.name.length === 3 ? m.name.substring(1) : m.name;
      
      if (text.includes(m.name) || text.includes(shortName)) {
        const lines = text.split(/\r?\n/);
        let amountPaid = m.amount; // 기본 각출금액 유지
        
        for (let line of lines) {
          if (line.includes(m.name) || line.includes(shortName)) {
            // 해당 라인에서 입금된 금액 패턴 추출 (예: 60,000 또는 60000 등)
            const numMatch = line.replace(/,/g, '').match(/\d{4,8}/);
            if (numMatch) {
              amountPaid = parseInt(numMatch[0], 10);
              break;
            }
          }
        }

        // 미납 상태였던 회원을 완료 처리하거나, 금액에 변동이 있을 경우 업데이트
        if (!m.isPaid || m.amount !== amountPaid) {
          if (!m.isPaid) {
            m.isPaid = true;
            m.paidAt = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });
            // 통장 잔고가 단독 명시되지 않았다면 실시간 누적 반영
            if (!balanceUpdated) {
              state.data.club_info.balance += amountPaid;
            }
          }
          m.amount = amountPaid;
          recognizedCount++;
          recognizedNames.push(m.name);
        }
      }
    });

    state.save();

    let summaryHtml = `• 🏦 <strong>회비납부 및 통장거래 분석 완료</strong> (파일명: ${fileName})<br>`;
    if (recognizedCount > 0) {
      summaryHtml += `• 회비 입금 매칭 성공: <strong>${recognizedCount}명</strong> (${recognizedNames.join(', ')})<br>`;
    } else {
      summaryHtml += `• 매칭된 신규 회비 입금 내역이 없습니다.<br>`;
    }

    if (balanceUpdated) {
      summaryHtml += `• 통장 최종 잔액 동기화: <strong>₩${newBalanceVal.toLocaleString()}</strong><br>`;
    }
    
    summaryHtml += `💡 <em>개인회비란, 회비수족관, 통장잔고에 연동되어 즉시 반영되었습니다!</em>`;

    ocrCalculatedSummary.innerHTML = summaryHtml;
    
    renderDashboard(); // 메인 화면, 수족관, 잔고 연동 갱신
    
    let toastMsg = "";
    if (recognizedCount > 0 && balanceUpdated) {
      toastMsg = `${recognizedCount}명 입금 연동 & 잔액 ₩${newBalanceVal.toLocaleString()}원 업데이트 완료!`;
    } else if (recognizedCount > 0) {
      toastMsg = `${recognizedCount}명의 입금 내역이 자동 반영되었습니다.`;
    } else if (balanceUpdated) {
      toastMsg = `통장 잔액이 ₩${newBalanceVal.toLocaleString()}원으로 동기화되었습니다.`;
    } else {
      toastMsg = `입금 내역이나 통장 잔액 변경 사항을 감지하지 못했습니다.`;
    }
    showToast(toastMsg);

    saveReceiptToDatabase({
      fileName,
      type: "finance_log",
      recognizedCount,
      balanceUpdated,
      newBalance: newBalanceVal,
      timestamp: new Date().toISOString()
    });
  }

  function saveReceiptToDatabase(receiptData) {
    if (isFirebaseEnabled && db) {
      db.collection("receipts").add({
        ...receiptData,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      })
      .then((docRef) => {
        console.log("Firebase 적재 성공 ID:", docRef.id);
        showToast("영수증 N분의 1 정산 내역이 파이어베이스에 업로드되었습니다! ☁️");
      })
      .catch((err) => {
        console.error("Firebase 적재 실패, 로컬 백업합니다:", err);
        saveToLocalHistory(receiptData);
        showToast("파이어베이스 전송 실패로 로컬 저장소에 정산 정보를 저장했습니다.");
      });
    } else {
      saveToLocalHistory(receiptData);
      showToast("영수증 N분의 1 정산 내역이 로컬 히스토리에 자동 저장되었습니다! 📂");
    }
  }

  function saveToLocalHistory(receiptData) {
    const historyKey = "good_friends_receipt_history";
    let history = [];
    try {
      history = JSON.parse(localStorage.getItem(historyKey)) || [];
    } catch(e) {}
    history.push(receiptData);
    localStorage.setItem(historyKey, JSON.stringify(history));
  }

  // 칩 렌더러 유지
  function renderExcludeChips() {
    excludeChipsContainer.innerHTML = "";
    state.data.members.forEach(member => {
      const chip = document.createElement("div");
      // 균등 분할 모드에서는 정보 조견 칩으로 시각화
      chip.className = `exclude-chip active`;
      chip.style.borderColor = "#3B82F6";
      chip.style.color = "#3B82F6";
      chip.textContent = member.name;
      excludeChipsContainer.appendChild(chip);
    });
  }

  function recalculateOCR() {
    state.calculateSplit([]); // 균등분배이므로 미참석 예외 없이 전원 나눔
    renderExcludeChips();
    
    const totalCount = state.data.members.length;
    const totalBill = 400000;
    const splitAmount = Math.round(totalBill / totalCount);

    ocrCalculatedSummary.innerHTML = `
      • 모임 총 경비: <strong>₩${totalBill.toLocaleString()}</strong> (1차 30만 + 2차 10만)<br>
      • 정산 인원: <strong>${totalCount}명</strong> (전원 균등 정산)<br>
      👉 <strong>자동 N분의 1 정산액:</strong> 인당 <strong>₩${splitAmount.toLocaleString()}</strong><br>
      💡 <em>정산 금액이 모든 모임원 정보에 자동으로 즉시 반영 및 저장 완료되었습니다!</em>
    `;

    renderDashboard();
  }

  // 독촉 페르소나 선택 기능 제거됨

  // ==========================================
  // [추가] AI 멤버 라이프 패턴 분석 함수
  // ==========================================
  function analyzeMemberLifePatterns(pasteText, members) {
    const insights = [];
    const categoryMap = {
      busy: {
        emoji: "🏃",
        title: "고단한 비즈니스맨",
        desc: "최근 야근과 업무가 잦아 피로도가 높아 보입니다.\n💡 안실장 분석결과: 과로가 우려되니 주말에는 꼭 충분한 수면을 취하세요. 이번 모임에서는 든든한 음식으로 몸보신을 하시면 좋겠습니다!"
      },
      hot: {
        emoji: "☀️",
        title: "더위와 싸우는 전사",
        desc: "더운 날씨에 불쾌지수가 많이 올라가신 것 같아 안타깝습니다.\n💡 안실장 분석결과: 시원한 음료로 수분 보충을 잊지 마세요. 우리 다음 모임은 에어컨 빵빵한 시원한 장소로 예약해두겠습니다!"
      },
      fastpayer: {
        emoji: "⚡",
        title: "솔선수범 리더",
        desc: "누구보다 빠르게 소식을 확인하고 모임에 적극적으로 동참하고 계십니다.\n💡 안실장 분석결과: 다른 회원들에게도 긍정적인 자극이 되고 있습니다. 언제나 모임의 모범이 되어 주셔서 감사드립니다!"
      },
      gatheringLover: {
        emoji: "🍻",
        title: "분위기 메이커",
        desc: "우리 모임의 윤활유 같은 존재! 맛있는 음식과 대화를 즐기시는 모습이 참 보기 좋습니다.\n💡 안실장 분석결과: 너무 잦은 음주는 건강을 해칠 수 있으니, 다음 모임 전까지는 간을 조금 쉬게 해주시면 어떨까요?"
      },
      silentObserver: {
        emoji: "🤫",
        title: "과묵한 수호자",
        desc: "단톡방에서는 말씀이 적으시지만 누구보다 모임에 진심인 분입니다.\n💡 안실장 분석결과: 혹시라도 말 못할 고민이 있으신 건 아닌지 걱정됩니다. 가끔은 가벼운 인사라도 남겨주시면 모두가 반가워할 거예요!"
      }
    };

    members.forEach(m => {
      const shortName = m.name.length === 3 ? m.name.substring(1) : m.name;
      const memberLines = pasteText.split(/\r?\n/).filter(line => {
        return line.includes(`[${m.name}]`) || line.includes(`[${shortName}]`);
      });

      let selectedInsight = categoryMap.silentObserver;

      if (memberLines.length > 0) {
        const combinedText = memberLines.join(" ");
        if (/바쁘|피곤|야근|일|회사|출근|프로젝트|미팅/.test(combinedText)) {
          selectedInsight = categoryMap.busy;
        } else if (/덥|더워|날씨|에어컨|여름|땀/.test(combinedText)) {
          selectedInsight = categoryMap.hot;
        } else if (/입금|보냈|이체|송금|완료|계좌/.test(combinedText)) {
          selectedInsight = categoryMap.fastpayer;
        } else if (/술|맥주|소주|고기|맛집|달리|회식|식사|안주/.test(combinedText)) {
          selectedInsight = categoryMap.gatheringLover;
        } else {
          selectedInsight = {
            emoji: "💬",
            title: "소통의 마술사",
            desc: "단톡방에서 친구들의 안부를 묻고 소소한 근황을 나누며 분위기를 훈훈하게 만드는 따뜻한 리액션 요정입니다."
          };
        }
      }

      insights.push({
        id: m.id,
        name: m.name,
        avatar: m.avatar,
        emoji: selectedInsight.emoji,
        title: selectedInsight.title,
        desc: selectedInsight.desc
      });
    });

    return insights;
  }



  // ==========================================
  // [4] 메인 대시보드 렌더러
  // ==========================================
  function renderDashboard() {
    const info = state.data.club_info;
    
    startCountdownTimer();
    balanceText.textContent = `₩${info.balance.toLocaleString()}`;

    // 멤버 그리드 렌더링
    memberGrid.innerHTML = "";
    state.data.members.forEach(member => {
      const card = document.createElement("div");
      card.className = `glass-card member-card ${member.isPaid ? 'paid' : 'pending'}`;
      
      const badgeText = member.isPaid ? "Paid" : `Pending ₩${member.amount.toLocaleString()}`;
      const badgeClass = member.isPaid ? "badge-paid" : "badge-pending";

      card.innerHTML = `
        <div class="avatar-container">
          <div class="avatar-ring"></div>
          <div class="avatar-img">${member.avatar}</div>
        </div>
        <div class="member-info">
          <span class="name">${member.name}</span>
          <span class="badge ${badgeClass}">${badgeText}</span>
        </div>
      `;

      card.addEventListener("click", () => {
        openMemberDetailModal(member.id);
      });

      memberGrid.appendChild(card);
    });

    aiResponsePreview.textContent = state.generateAIBriefing();
    renderAquarium();
  }

  // 이체 입금 로그 입력 기능 제거됨

  // 파이어베이스 및 로컬 스토리지 브리핑 자동 저장 유틸리티 함수
  function saveBriefingToDatabase(briefingText) {
    const nowStr = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    const localKey = "good_friends_briefing_history";
    
    // 로컬 저장소 저장
    let history = [];
    try {
      history = JSON.parse(localStorage.getItem(localKey)) || [];
    } catch(e) {}
    
    // 중복 저장 방지 (최근 1개와 동일하면 패스)
    if (history.length === 0 || history[history.length - 1].content !== briefingText) {
      history.push({ date: nowStr, content: briefingText });
      localStorage.setItem(localKey, JSON.stringify(history));
    }

    if (isFirebaseEnabled && db) {
      db.collection("briefing_history").add({
        content: briefingText,
        date: nowStr,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      }).catch(err => console.error("Firebase 브리핑 저장 실패:", err));
    }
  }

  // 과거 브리핑 아카이브 모달 제어
  const briefingHistoryModal = document.getElementById("briefing-history-modal");
  const btnOpenBriefingHistory = document.getElementById("btn-open-briefing-history");
  const btnCloseBriefingHistory = document.getElementById("btn-close-briefing-history");
  const briefingHistoryList = document.getElementById("briefing-history-list");
  const briefingHistoryDetail = document.getElementById("briefing-history-detail");
  const briefingDetailDate = document.getElementById("briefing-detail-date");
  const briefingDetailTextarea = document.getElementById("briefing-detail-textarea");
  const btnCopyHistoryDetail = document.getElementById("btn-copy-history-detail");

  if (btnOpenBriefingHistory) {
    btnOpenBriefingHistory.addEventListener("click", () => {
      loadBriefingHistoryList();
    });
  }

  if (btnCloseBriefingHistory) {
    btnCloseBriefingHistory.addEventListener("click", () => {
      briefingHistoryModal.classList.remove("active");
    });
  }

  function loadBriefingHistoryList() {
    briefingHistoryList.innerHTML = "";
    briefingHistoryDetail.classList.add("hidden");
    
    const localKey = "good_friends_briefing_history";
    let localHistory = [];
    try {
      localHistory = JSON.parse(localStorage.getItem(localKey)) || [];
    } catch(e) {}

    // 파이어베이스 결합 및 정렬
    if (isFirebaseEnabled && db) {
      db.collection("briefing_history").orderBy("timestamp", "desc").limit(20).get()
        .then((querySnapshot) => {
          let fbHistory = [];
          querySnapshot.forEach((doc) => {
            const d = doc.data();
            fbHistory.push({ date: d.date, content: d.content });
          });
          
          if (fbHistory.length > 0) {
            renderHistoryList(fbHistory);
          } else {
            renderHistoryList(localHistory.reverse());
          }
        })
        .catch((err) => {
          console.warn("Firebase 히스토리 로드 실패, 로컬 사용:", err);
          renderHistoryList(localHistory.reverse());
        });
    } else {
      renderHistoryList(localHistory.reverse());
    }
    
    briefingHistoryModal.classList.add("active");
  }

  function renderHistoryList(items) {
    briefingHistoryList.innerHTML = "";
    if (items.length === 0) {
      briefingHistoryList.innerHTML = `<div style="text-align: center; color: rgba(255,255,255,0.4); font-size: 0.7rem; padding: 20px;">기록된 과거 브리핑 내역이 없습니다.</div>`;
      return;
    }

    items.forEach((item) => {
      const itemBtn = document.createElement("div");
      itemBtn.className = "glass-card";
      itemBtn.style.padding = "10px 14px";
      itemBtn.style.cursor = "pointer";
      itemBtn.style.border = "1px solid rgba(255,255,255,0.06)";
      itemBtn.style.transition = "all 0.2s ease";
      itemBtn.style.fontSize = "0.75rem";
      itemBtn.style.display = "flex";
      itemBtn.style.justifyContent = "space-between";
      itemBtn.style.alignItems = "center";
      
      itemBtn.innerHTML = `
        <span style="font-weight: 600; color: #FFFFFF;">📅 ${item.date} 브리핑</span>
        <span class="material-symbols-outlined" style="font-size: 0.95rem; color: #8B5CF6;">chevron_right</span>
      `;
      
      itemBtn.addEventListener("mouseover", () => {
        itemBtn.style.borderColor = "rgba(139, 92, 246, 0.4)";
        itemBtn.style.transform = "translateX(3px)";
      });
      itemBtn.addEventListener("mouseout", () => {
        itemBtn.style.borderColor = "rgba(255,255,255,0.06)";
        itemBtn.style.transform = "none";
      });

      itemBtn.addEventListener("click", () => {
        briefingDetailDate.textContent = `📅 ${item.date} 생성된 리포트`;
        briefingDetailTextarea.value = item.content;
        briefingHistoryDetail.classList.remove("hidden");
        
        // 상세조회 영역 노출 시 부드럽게 스크롤
        setTimeout(() => {
          briefingHistoryModal.scrollTo({ top: briefingHistoryModal.scrollHeight, behavior: 'smooth' });
        }, 100);
      });

      briefingHistoryList.appendChild(itemBtn);
    });
  }

  // 과거 히스토리 모달 상세 복사 기능
  if (btnCopyHistoryDetail) {
    btnCopyHistoryDetail.addEventListener("click", () => {
      const text = briefingDetailTextarea.value;
      navigator.clipboard.writeText(text).then(() => {
        showToast("선택한 과거 브리핑 문구가 성공적으로 클립보드에 복사되었습니다! 📋");
      });
    });
  }

  // 카카오톡 알림 브리핑 버튼 클릭 처리
  btnBriefing.addEventListener("click", () => {
    const textToCopy = state.generateAIBriefing();
    aiResponsePreview.textContent = textToCopy;
    
    // 모달 내 텍스트 에어리어에도 브리핑 문구 노출
    briefingTextarea.value = textToCopy;
    
    // 자동 저장
    saveBriefingToDatabase(textToCopy);

    navigator.clipboard.writeText(textToCopy).then(() => {
      const originalText = btnBriefing.textContent;
      btnBriefing.textContent = "📋 클립보드에 브리핑 복사 완료!";
      btnBriefing.style.background = "linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)";
      btnBriefing.style.boxShadow = "0 6px 20px rgba(239, 68, 68, 0.3)";

      setTimeout(() => {
        btnBriefing.textContent = originalText;
        btnBriefing.style.background = "";
        btnBriefing.style.boxShadow = "";
      }, 1500);

      const rate = state.getCollectionRate();
      modalProgressPercent.textContent = `${rate}%`;
      
      kakaoShareModal.classList.add("active");
      
      setTimeout(() => {
        modalProgressFill.style.width = `${rate}%`;
      }, 150);

    }).catch(err => {
      console.error("복사 실패: ", err);
    });
  });

  // 모달 버튼 액션 처리
  if (btnModalOpenKakao) {
    btnModalOpenKakao.addEventListener("click", () => {
      window.open(state.data.club_info.kakao_chat_link, "_blank");
      closeModal();
    });
  }

  btnModalClose.addEventListener("click", () => {
    closeModal();
  });

  const successIconContainer = document.querySelector(".success-icon-container");
  if (successIconContainer) {
    successIconContainer.addEventListener("click", () => {
      closeModal();
    });
  }

  function closeModal() {
    modalProgressFill.style.width = "0%";
    kakaoShareModal.classList.remove("active");
  }

  // ==========================================
  // [5] 다음 모임 일정 인라인 에디팅 기능 연동 (총무 모드에서만 수정 가능)
  // ==========================================
  gatherInfoContainer.addEventListener("click", (e) => {
    if (e.target === gatheringInput) return;
    if (!isAdminMode) {
      showToast("모임 일정 수정은 총무 모드가 활성화되었을 때만 가능합니다. 🔑");
      return;
    }
    
    countdownText.classList.add("hidden");
    gatheringInput.classList.remove("hidden");
    gatheringInput.value = state.data.club_info.next_gathering;
    gatheringInput.focus();
  });

  function saveGatheringSchedule() {
    const val = gatheringInput.value.trim();
    if (val) {
      state.data.club_info.next_gathering = val;
      state.save();
      countdownText.textContent = val;
      showToast("모임 일정이 정상적으로 동기화되었습니다! ✏️");
    }
    gatheringInput.classList.add("hidden");
    countdownText.classList.remove("hidden");
    renderDashboard();
  }

  gatheringInput.addEventListener("blur", saveGatheringSchedule);
  gatheringInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      saveGatheringSchedule();
    }
  });

  // ==========================================
  // [6] 개인별 상세 정산 내역 모달 바인딩 (현재 날짜 연동 표기)
  // ==========================================
  function openMemberDetailModal(memberId) {
    const member = state.data.members.find(m => m.id === memberId);
    if (!member) return;

    currentSelectedMemberId = memberId;
    mdAvatar.textContent = member.avatar;
    mdName.textContent = `${member.name} 님`;
    mdRole.textContent = member.role.toUpperCase();

    const totalMembers = state.data.members.length;
    const splitAmount = Math.round(400000 / totalMembers);

    mdFirstBill.textContent = `₩${Math.round(300000 / totalMembers).toLocaleString()}`;
    mdSecondBill.textContent = `₩${Math.round(100000 / totalMembers).toLocaleString()} (N/1 균등 분배)`;
    mdTotalBill.textContent = `₩${member.amount.toLocaleString()}`;

    // 완납 시 현재 날짜 기준 납부일 동적 표기 및 빨간색 테마, 미납 시 파란색 테마
    if (member.isPaid) {
      const paidDate = member.paidAt || new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });
      mdStatusBadge.textContent = `납부 완료 (${paidDate})`;
      mdStatusBadge.className = `badge badge-paid`;
    } else {
      mdStatusBadge.textContent = '미납 대기 (Pending)';
      mdStatusBadge.className = `badge badge-pending`;
    }

    // 알림글/메모 데이터 로드 및 권한 바인딩
    mdMemoInput.value = member.memo || "";
    if (isAdminMode) {
      mdMemoInput.removeAttribute("disabled");
      memoAdminBadge.style.display = "inline-block";
      btnTogglePaidManual.style.display = "block"; // 총무 모드일 때만 납부 버튼 활성화
    } else {
      mdMemoInput.setAttribute("disabled", "true");
      memoAdminBadge.style.display = "none";
      btnTogglePaidManual.style.display = "none";  // 일반 모드일 때는 납부 버튼 미노출
    }

    memberDetailModal.classList.add("active");
  }

  // 개인 모달 내 납부 여부 상태 수동 전환
  btnTogglePaidManual.addEventListener("click", () => {
    if (currentSelectedMemberId) {
      toggleMemberPaid(currentSelectedMemberId);
      openMemberDetailModal(currentSelectedMemberId);
      showToast("회원의 납부 상태가 정상적으로 변경되었습니다!");
    }
  });

  // 개인 모달 내 1:1 카톡 정산 요청 복사
  btnMemberModalRemind.addEventListener("click", () => {
    if (currentSelectedMemberId) {
      const member = state.data.members.find(m => m.id === currentSelectedMemberId);
      if (member) {
        let reminderText = "";
        if (member.isPaid) {
          reminderText = `🎉 [좋은친구들] ${member.name} 님, 회비 ₩${member.amount.toLocaleString()}원 납부 완료를 확인했습니다. 감사합니다!`;
        } else {
          reminderText = `📢 [좋은친구들 회비 독촉] ${member.name} 님, 아직 정산되지 않은 회비 ₩${member.amount.toLocaleString()}원이 있습니다. 아래 모임 통장 계좌로 송금 부탁드립니다!\n🏦 국민은행 1234-5678-90 좋은친구들`;
        }

        navigator.clipboard.writeText(reminderText).then(() => {
          showToast(`${member.name} 님 1:1 정산 문구가 클립보드에 복사되었습니다!`);
          setTimeout(() => {
            window.open(state.data.club_info.kakao_chat_link, "_blank");
          }, 800);
        });
      }
    }
  });

  btnCloseMemberModal.addEventListener("click", () => {
    memberDetailModal.classList.remove("active");
    currentSelectedMemberId = null;
  });

  // ==========================================
  // [7] 추가 고도화 연동 기능 (어드민 / D-Day / 수동 브리핑 복사)
  // ==========================================
  const adminToggleCheckbox = document.getElementById("admin-toggle-checkbox");
  const mdMemoInput = document.getElementById("md-memo-input");
  const memoAdminBadge = document.getElementById("memo-admin-badge");
  const briefingTextarea = document.getElementById("briefing-textarea");
  const btnCopyBriefingManual = document.getElementById("btn-copy-briefing-manual");
  const kakaoRawPaste = document.getElementById("kakao-raw-paste");

  let isAdminMode = false;
  let countdownInterval = null;

  briefingTextarea.readOnly = true; // 기본값: 일반 회원은 읽기 전용
  if (kakaoRawPaste) {
    kakaoRawPaste.readOnly = true;
    kakaoRawPaste.style.opacity = "0.5";
    kakaoRawPaste.placeholder = "🔒 총무 모드를 활성화(우측 상단 방패 아이콘 토글)하면 입력 및 붙여넣기가 가능합니다.";
    
    kakaoRawPaste.addEventListener("click", () => {
      if (!isAdminMode) {
        showToast("🔑 카톡 요약 및 붙여넣기 기능은 총무 모드에서만 사용 가능합니다! (PIN: 1234)");
      }
    });
  }

  // 브리핑 텍스트 에어리어 복사/붙여넣기 시 AI 요약 (상호작용)
  if (kakaoRawPaste) {
    kakaoRawPaste.addEventListener("paste", (e) => {
      if (!isAdminMode) {
        e.preventDefault();
        showToast("총무 모드에서만 수정 가능합니다. 🔑");
        return;
      }

      const pasteData = (e.clipboardData || window.clipboardData).getData('text');
      
      if (pasteData.length > 5) {
        e.preventDefault();
        showToast("💡 AI가 카카오톡 대화에서 텍스트만 추출하여 핵심 맥락을 요약 중입니다...");
        
        setTimeout(() => {
          // 카카오톡 대화 정제 (이모티콘, 괄호 태그, 미디어 플레이스홀더 필터링)
          // 1. 괄호 [ ] 내용 제거 (예: [이름] [시간] 등)
          let cleaned = pasteData.replace(/\[.*?\]/g, '');
          
          // 2. 이모지/이모티콘 특수문자 제거
          const emojiRegex = /[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]/g;
          cleaned = cleaned.replace(emojiRegex, '');
          
          // 3. 라인별 분석 및 미디어 안내문구 제외
          const lines = cleaned.split(/\r?\n/)
            .map(l => l.trim())
            .filter(l => {
              if (l.length < 3) return false;
              // 사진, 동영상, 이모티콘 등의 단순 알림 줄 제외
              if (/^(사진|동영상|파일|이모티콘|보이스톡|샵검색|대화 시작)$/.test(l)) return false;
              // 일상 잡담 제거 (날씨, 안부인사 등)
              if (/더웠|날씨|더위|추위|안녕|반갑|감사|고마|잘자|좋은아침|아침|점심|저녁|식사|더웠으요/.test(l)) return false;
              return true;
            });

          // 4. 핵심 맥락 추출 (일정, 회비, 공지사항 키워드 매칭)
          const scheduleKeywords = /일정|모임|장소|시간|요일|날짜|만나|약속|예약|동탄|수원|갈비|횟집|식당|고기/;
          const financeKeywords = /회비|입금|정산|송금|잔액|이체|은행|계좌|납부|미납|금액|돈/;
          const announcementKeywords = /공지|중요|필독|알림|결정|공식/;

          let scheduleLogs = [];
          let financeLogs = [];
          let generalLogs = [];

          lines.forEach(l => {
            if (scheduleKeywords.test(l)) {
              scheduleLogs.push(l);
            } else if (financeKeywords.test(l)) {
              financeLogs.push(l);
            } else if (announcementKeywords.test(l)) {
              generalLogs.push(l);
            } else {
              generalLogs.push(l);
            }
          });

          let summaries = [];
          if (scheduleLogs.length > 0) {
            summaries.push(`🗓️ 모임 일정 관련: "${scheduleLogs[0]}"`);
          }
          if (financeLogs.length > 0) {
            summaries.push(`💰 회비 정산 관련: "${financeLogs[0]}"`);
          }
          if (generalLogs.length > 0) {
            // 가장 긴 문장이 핵심일 가능성이 높음
            generalLogs.sort((a, b) => b.length - a.length);
            summaries.push(`📢 공지 및 중요 사항: "${generalLogs[0]}"`);
          }

          // 만약 키워드 매칭으로 잡히는 것이 없으면 원본 중 가장 긴 줄 2개 반환
          if (summaries.length === 0) {
            const fallbackLines = pasteData.split(/\r?\n/)
              .map(l => l.trim())
              .filter(l => l.length > 5 && !/\[.*?\]/.test(l))
              .sort((a, b) => b.length - a.length);
            if (fallbackLines.length > 0) {
              summaries.push(`📌 핵심 대화 요약: "${fallbackLines.slice(0, 2).join(' / ')}"`);
            } else {
              summaries.push("📌 분석된 모임 핵심 대화 내용이 없습니다.");
            }
          }

          // 5. 멤버 라이프 패턴 정밀 분석 호출 및 상태 갱신
          const memberInsights = analyzeMemberLifePatterns(pasteData, state.data.members);
          state.data.club_info.member_insights = memberInsights;

          const summaryText = summaries.join('\n');
          
          // 요약 결과를 붙여넣기 입력창에 덮어쓰기하여 표기
          kakaoRawPaste.value = summaryText;

          state.data.club_info.meeting_summary = summaryText;
          state.save();

          const nowStr = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });
          
          // 파이어베이스에 요약본 및 멤버 분석 데이터 자동 저장
          if (isFirebaseEnabled && db) {
            db.collection("briefing_summaries").add({
              summary: summaryText,
              member_insights: memberInsights,
              date: nowStr,
              timestamp: firebase.firestore.FieldValue.serverTimestamp()
            }).catch(err => console.error("Firebase 요약 저장 실패:", err));
          }

          // 전체 브리핑 미리보기 및 렌더링 즉시 갱신
          renderDashboard();
          
          const newBriefing = state.generateAIBriefing();
          briefingTextarea.value = newBriefing;
          aiResponsePreview.textContent = newBriefing;
          
          saveBriefingToDatabase(newBriefing);
          
          showToast("텍스트 추출 및 멤버 라이프 패턴 분석 완료! ✨");
        }, 1000);
      }
    });
  }

  // 어드민(총무) 모드 스위치 처리 (비밀번호 인증 잠금 단계 추가)
  adminToggleCheckbox.addEventListener("change", () => {
    if (adminToggleCheckbox.checked) {
      const pin = prompt("총무 모드를 활성화하려면 인증 비밀번호(PIN)를 입력하세요:");
      const correctPin = state.data.club_info.admin_pin || "1234";
      
      if (pin === correctPin) {
        isAdminMode = true;
        briefingTextarea.readOnly = false;
        if (kakaoRawPaste) {
          kakaoRawPaste.readOnly = false;
          kakaoRawPaste.style.opacity = "1";
          kakaoRawPaste.placeholder = "여기에 카카오톡 대화방 복사글을 붙여넣으세요. AI가 핵심 사항만 요약하여 브리핑에 반영합니다.";
        }
        showToast("🔑 총무 모드가 활성화되었습니다. 모든 관리 권한이 열립니다!");
      } else {
        showToast("❌ 비밀번호가 올바르지 않습니다. 접근이 거부되었습니다.");
        adminToggleCheckbox.checked = false;
        isAdminMode = false;
        briefingTextarea.readOnly = true;
        if (kakaoRawPaste) {
          kakaoRawPaste.readOnly = true;
          kakaoRawPaste.style.opacity = "0.5";
          kakaoRawPaste.placeholder = "🔒 총무 모드를 활성화(우측 상단 방패 아이콘 토글)하면 입력 및 붙여넣기가 가능합니다.";
        }
      }
    } else {
      isAdminMode = false;
      briefingTextarea.readOnly = true;
      if (kakaoRawPaste) {
        kakaoRawPaste.readOnly = true;
        kakaoRawPaste.style.opacity = "0.5";
        kakaoRawPaste.placeholder = "🔒 총무 모드를 활성화(우측 상단 방패 아이콘 토글)하면 입력 및 붙여넣기가 가능합니다.";
      }
      showToast("👥 일반 모드로 전환되었습니다. 읽기 전용 상태입니다.");
    }
    
    // 일정 수정 아이콘(연필)의 노출/숨김 제어
    const gatheringEditIcon = document.getElementById("gathering-edit-icon");
    if (gatheringEditIcon) {
      gatheringEditIcon.style.display = isAdminMode ? "inline-block" : "none";
    }

    // 현재 모달 활성화 중이면 UI 권한 즉시 갱신
    if (currentSelectedMemberId) {
      openMemberDetailModal(currentSelectedMemberId);
    }
  });

  // 개별 메모 입력 완료(포커스 해제) 시 자동 저장
  mdMemoInput.addEventListener("blur", () => {
    if (currentSelectedMemberId && isAdminMode) {
      const member = state.data.members.find(m => m.id === currentSelectedMemberId);
      if (member) {
        member.memo = mdMemoInput.value.trim();
        state.save();
        showToast(`${member.name} 님의 알림글이 저장되었습니다. 💾`);
        renderDashboard();
      }
    }
  });

  // 공유 팝업 내 문구 수정 후 복사
  btnCopyBriefingManual.addEventListener("click", () => {
    const text = briefingTextarea.value.trim();
    
    // 수동 수정본도 자동 저장
    saveBriefingToDatabase(text);

    navigator.clipboard.writeText(text).then(() => {
      const originalText = btnCopyBriefingManual.textContent;
      btnCopyBriefingManual.textContent = "📋 클립보드에 다시 복사 완료!";
      btnCopyBriefingManual.style.borderColor = "#EF4444";
      btnCopyBriefingManual.style.color = "#EF4444";
      setTimeout(() => {
        btnCopyBriefingManual.textContent = originalText;
        btnCopyBriefingManual.style.borderColor = "";
        btnCopyBriefingManual.style.color = "";
      }, 1500);
      showToast("수정된 브리핑 문구가 성공적으로 복사되었습니다. 📋");
    });
  });

  // 실시간 디데이 계산 타이머 구현
  function startCountdownTimer() {
    if (countdownInterval) clearInterval(countdownInterval);

    function updateTimer() {
      const targetStr = state.data.club_info.next_gathering;
      
      // 날짜 양식 정규식 매칭 (예: 2026-06-15 19:00 또는 2026.06.15)
      const dateRegex = /(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\s+(\d{1,2}):(\d{1,2}))?/;
      const match = targetStr.match(dateRegex);

      if (match) {
        const year = parseInt(match[1]);
        const month = parseInt(match[2]) - 1;
        const day = parseInt(match[3]);
        const hour = match[4] ? parseInt(match[4]) : 19;
        const min = match[5] ? parseInt(match[5]) : 0;

        const targetDate = new Date(year, month, day, hour, min);
        const now = new Date();
        const diff = targetDate - now;

        if (diff <= 0) {
          countdownText.textContent = "모임 진행 중! 🎉";
          countdownText.style.fontSize = "1.0rem";
          archiveCompletedGathering(targetStr);
          return;
        }

        const d = Math.floor(diff / (1000 * 60 * 60 * 24));
        const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const m = Math.floor((diff / (1000 * 60)) % 60);
        const s = Math.floor((diff / 1000) % 60);

        countdownText.textContent = `${d}일 ${h}시간 ${m}분 ${s}초 남음`;
        countdownText.style.fontSize = "1.0rem";
      } else {
        countdownText.textContent = targetStr;
        countdownText.style.fontSize = "1.1rem";
      }
    }

    updateTimer();
    countdownInterval = setInterval(updateTimer, 1000);
  }

  // 완료된 모임 내역 자동 아카이빙 및 저장 처리
  function archiveCompletedGathering(gatheringName) {
    state.data.gathering_history = state.data.gathering_history || [];
    const exists = state.data.gathering_history.some(h => h.gathering === gatheringName);
    if (exists || gatheringName.includes("새로운 모임")) return;

    // 모임 결과 레코드 생성
    const archiveRecord = {
      gathering: gatheringName,
      archivedAt: new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }),
      totalBalance: state.data.club_info.balance,
      collectionRate: state.getCollectionRate(),
      paidMembers: state.data.members.filter(m => m.isPaid).map(m => m.name)
    };

    state.data.gathering_history.push(archiveRecord);

    // 차기 모임을 준비하기 위해 모든 회원의 회비 납부 상태 미납(false)으로 자동 리셋
    state.data.members.forEach(m => {
      m.isPaid = false;
      delete m.paidAt;
    });

    // 다음 모임 일정 안내 리셋
    state.data.club_info.next_gathering = "새로운 모임 일정을 등록해주세요";
    state.save();

    showToast("🔔 완료된 모임 정보가 자동으로 아카이빙 및 저장되었습니다!");
    renderDashboard();
  }

  // 초기 시작 렌더링 세팅
  renderDashboard();
});
