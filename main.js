// KÖKLERDEN GÖKLERE - SIFIRLANMIŞ MAIN.JS
// Global Veri: window.nasihatData (data.js üzerinden gelir)

document.addEventListener("DOMContentLoaded", () => {
  if (typeof nasihatData === 'undefined') {
    console.error("Veri dosyası (data.js) yüklenemedi. Path'leri kontrol edin.");
    return;
  }

  /* -----------------------------------------------------------
     1. Web Speech API (Metin Seslendirme Modülü)
  ----------------------------------------------------------- */
  const tts = window.speechSynthesis;
  let currentWordIdx = 0;
  let isSpeaking = false;
  let activeAudioBtn = null;

  function stopAudio() {
    tts.cancel();
    isSpeaking = false;
    if (activeAudioBtn) {
      activeAudioBtn.classList.remove('active');
      activeAudioBtn.innerText = '▶ Sesli Dinle';
      activeAudioBtn = null;
    }
  }

  function playAudio(text, btnElement) {
    if (isSpeaking && activeAudioBtn === btnElement) {
      stopAudio(); 
      return;
    }
    stopAudio();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'tr-TR';
    utterance.rate = 0.85;

    const trVoices = tts.getVoices().filter(v => v.lang.includes('tr'));
    if (trVoices.length > 0) utterance.voice = trVoices[0];

    utterance.onstart = () => {
      isSpeaking = true;
      activeAudioBtn = btnElement;
      btnElement.classList.add('active');
      btnElement.innerText = '⏸ Durdur';
    };
    
    utterance.onend = () => stopAudio();
    utterance.onerror = () => stopAudio();

    tts.speak(utterance);
  }

  /* -----------------------------------------------------------
     2. NASİHATLER EKRANI (Müze Kartları & Ekran Modalı)
  ----------------------------------------------------------- */
  const cardsContainer = document.getElementById('cards-container');
  const modalOverlay = document.getElementById('nasihat-modal');

  if (cardsContainer && modalOverlay) {
    const modalBody = document.getElementById('modal-body');
    const modalCloseBtn = document.getElementById('modal-close-btn');

    const storedUserUGC = JSON.parse(localStorage.getItem('userNasihatler') || '[]');
    const combinedData = [...nasihatData, ...storedUserUGC];

    // 1. Array üzerinden kartları DOM'a bas
    combinedData.forEach((veri) => {
      const cardHTML = `
        <div class="museum-card" style="cursor: pointer;">
          <div class="museum-card-img-wrapper">
            <img src="${veri.gorsel_path}" alt="${veri.baslik}">
          </div>
          <p style="text-transform: uppercase; letter-spacing: 1px; font-size: 0.8rem; color: var(--accent-terracotta);">
            ${veri.isim} (${veri.yas})
          </p>
          <h3>${veri.baslik}</h3>
          <p style="font-size: 1rem; color: #666; flex-grow:1;">${veri.ozet}</p>
          <span style="font-weight: bold; font-family: var(--font-serif); font-size: 1.2rem; color: var(--text-sepia);">Oku & Dinle &rarr;</span>
        </div>
      `;
      // Convert to Document Fragment for strict EventListener binding
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = cardHTML;
      const cardEl = tempDiv.firstElementChild;

      // Event Listener (Modal Açılışı)
      cardEl.addEventListener('click', () => {
        // Metinleri paragraflara bölmek (Temiz görünüm)
        const pureMetinParagraflari = veri.metin
          .split(/\\n\\n|\\n/)
          .filter(p => p.trim() !== '')
          .map(p => `<p style="text-align: justify; margin-bottom: 20px;">${p.trim()}</p>`)
          .join('');

        modalBody.innerHTML = `
          <p style="color: var(--accent-terracotta); font-weight: bold; letter-spacing: 2px; text-transform: uppercase;">
             ${veri.isim} / ${veri.yas} Y.
          </p>
          <h2 style="font-size: 3rem; margin-bottom: 30px;">${veri.baslik}</h2>
          <button class="btn-audio" id="modal-ses-btn">▶ Sesli Dinle</button>
          <div style="font-size: 1.15rem; line-height: 1.9; color: var(--text-sepia);">
            ${pureMetinParagraflari}
          </div>
        `;

        // Ses butonuna olay bağla
        const sesBtn = document.getElementById('modal-ses-btn');
        sesBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          playAudio(veri.metin, sesBtn);
        });

        // Modalı göster
        modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden'; // Arka plan kaymasını durdur
      });

      cardsContainer.appendChild(cardEl);
    });

    // Kapatma Fonksiyonları
    const closeModal = () => {
      stopAudio();
      modalOverlay.classList.remove('active');
      document.body.style.overflow = 'auto';
    };

    modalCloseBtn.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });
  }

  /* -----------------------------------------------------------
     3. GALERİ EKRANI (Lightbox Mekanizması)
  ----------------------------------------------------------- */
  const galleryContainer = document.getElementById('gallery-container');
  const lightbox = document.getElementById('lightbox');

  if (galleryContainer && lightbox) {
    const lbImg = document.getElementById('lb-img');
    const lbClose = document.getElementById('lb-close');
    const lbPrev = document.getElementById('lb-prev');
    const lbNext = document.getElementById('lb-next');

    // Benzersiz resimleri al
    const uniqueImages = [...new Set(nasihatData.map(d => d.gorsel_path))];
    let currentIndex = 0;

    // Galeri inşası
    uniqueImages.forEach((imgSrc, index) => {
      const imgEl = document.createElement('div');
      imgEl.className = 'gallery-item';
      imgEl.innerHTML = `<img src="${imgSrc}" loading="lazy" alt="Arşiv Görseli ${index+1}">`;
      
      imgEl.addEventListener('click', () => {
        currentIndex = index;
        lbImg.src = uniqueImages[currentIndex];
        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
      });
      galleryContainer.appendChild(imgEl);
    });

    // Lightbox Navigasyonları
    const showNext = () => {
      currentIndex = (currentIndex + 1) % uniqueImages.length;
      lbImg.src = uniqueImages[currentIndex];
    };
    const showPrev = () => {
      currentIndex = (currentIndex - 1 + uniqueImages.length) % uniqueImages.length;
      lbImg.src = uniqueImages[currentIndex];
    };

    lbNext.addEventListener('click', showNext);
    lbPrev.addEventListener('click', showPrev);
    
    // Kapatma
    const closeLightbox = () => {
      lightbox.classList.remove('active');
      document.body.style.overflow = 'auto';
    };
    lbClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target.className === 'lightbox-img-wrapper') {
        closeLightbox();
      }
    });

    // Klavye kontrolleri
    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('active')) return;
      if (e.key === 'ArrowRight') showNext();
      if (e.key === 'ArrowLeft') showPrev();
      if (e.key === 'Escape') closeLightbox();
    });
  }

  /* -----------------------------------------------------------
     4. QUİZ (Hafıza Sınavı) Mekanizması
  ----------------------------------------------------------- */
  const quizContent = document.getElementById('quiz-content');
  const btnStart = document.getElementById('start-btn');
  const scoreDisplay = document.getElementById('quiz-score');

  if (quizContent && btnStart) {
    let currentQ = 0;
    let score = 0;

    // Önceki skoru çek
    const savedScore = localStorage.getItem('nasihat_score');
    if (savedScore) {
      scoreDisplay.innerText = `Önceki Başarınız: ${savedScore} Puan`;
    }

    const showQuestion = () => {
      if (currentQ >= nasihatData.length) {
        // Quiz Bitti
        const finalPuan = Math.round((score / nasihatData.length) * 100);
        localStorage.setItem('nasihat_score', finalPuan);
        scoreDisplay.innerText = `Güncel Skorunuz: ${finalPuan} Puan`;
        
        quizContent.innerHTML = `
          <div style="text-align: center; padding: 40px 0;">
            <span style="font-size: 5rem;">🏆</span>
            <h2 style="font-size: 3rem; color: var(--accent-terracotta);">Sınav Tamamlandı</h2>
            <p style="font-size: 1.5rem; margin-top: 20px;">12 soru üzerinden ${score} doğru cevap verdiniz.</p>
            <button id="restart-btn" style="margin-top: 30px; padding: 15px 40px; background: var(--text-sepia); color: white; border: none; cursor: pointer; font-size: 1.2rem;">Yeniden Sınan</button>
          </div>
        `;
        document.getElementById('restart-btn').addEventListener('click', () => {
          currentQ = 0; score = 0; showQuestion();
        });
        return;
      }

      const qData = nasihatData[currentQ];
      const html = `
        <p style="font-family: var(--font-serif); font-size: 1.2rem; color: gray;">Soru ${currentQ + 1} / ${nasihatData.length}</p>
        <h3 style="font-size: 2rem; margin: 20px 0 40px 0;">${qData.soru}</h3>
        <div>
          ${qData.cevaplar.map((secenek, i) => `
            <button class="quiz-option" data-ans="${i}">${secenek}</button>
          `).join('')}
        </div>
      `;
      quizContent.innerHTML = html;

      // Click dinleyicileri ata
      const options = quizContent.querySelectorAll('.quiz-option');
      options.forEach(opt => {
        opt.addEventListener('click', (e) => {
          // Çoklu tıklamayı engelle
          if (quizContent.classList.contains('locked')) return;
          quizContent.classList.add('locked');

          const userAns = parseInt(e.target.getAttribute('data-ans'));
          if (userAns === qData.dogru) {
            e.target.classList.add('correct');
            score++;
          } else {
            e.target.classList.add('wrong');
            // Doğrusunu yeşil yap
            document.querySelector(`.quiz-option[data-ans="${qData.dogru}"]`).classList.add('correct');
          }

          setTimeout(() => {
            quizContent.classList.remove('locked');
            currentQ++;
            showQuestion();
          }, 1500); // 1.5 sn sonra diğer soru
        });
      });
    };

    btnStart.addEventListener('click', () => {
      currentQ = 0;
      score = 0;
      showQuestion();
    });
  }

  /* -----------------------------------------------------------
     5. UGC FORM İŞLEMLERİ (Mirasa Katıl)
  ----------------------------------------------------------- */
  const katkiForm = document.getElementById('katki-form');
  const successMsg = document.getElementById('success-msg');

  if (katkiForm) {
    const fileInput = document.getElementById('user-photo');
    const fileLbl = document.getElementById('file-upload-lbl');

    if (fileInput && fileLbl) {
      fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
          fileLbl.innerText = "📷 " + fileInput.files[0].name;
        } else {
          fileLbl.innerText = "📷 Fotoğraf Seç (İsteğe Bağlı)";
        }
      });
    }

    katkiForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const submitBtn = katkiForm.querySelector('.btn-submit');
      if(submitBtn) {
        submitBtn.innerText = "İşleniyor...";
        submitBtn.disabled = true;
      }

      const adYasStr = document.getElementById('isimYas').value.trim();
      const baslikStr = document.getElementById('baslik').value.trim();
      const metinStr = document.getElementById('metin').value.trim();

      let isim = adYasStr;
      let yas = "";
      const ageMatch = adYasStr.match(/\((\d+)\)/);
      if (ageMatch) {
         yas = parseInt(ageMatch[1]);
         isim = adYasStr.split('(')[0].trim();
      }

      let finalGorselPath = "./public/images/old_wooden_door.png";
      
      const file = fileInput ? fileInput.files[0] : null;
      if (file) {
        try {
          finalGorselPath = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
              const img = new Image();
              img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                const MAX_WIDTH = 500;
                if (width > MAX_WIDTH) {
                  height = Math.round((height * MAX_WIDTH) / width);
                  width = MAX_WIDTH;
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
                resolve(dataUrl);
              };
              img.onerror = () => reject("Image load fail");
              img.src = event.target.result;
            };
            reader.onerror = () => reject("File read fail");
            reader.readAsDataURL(file);
          });
        } catch (error) {
          console.error("Compression Error:", error);
        }
      }

      const yeniAni = {
        id: "ugc-" + Date.now(),
        isim: isim,
        yas: yas || "Bilinmiyor",
        baslik: baslikStr,
        ozet: metinStr.length > 100 ? metinStr.substring(0, 100) + "..." : metinStr,
        metin: metinStr,
        gorsel_path: finalGorselPath 
      };

      const storedUserUGC = JSON.parse(localStorage.getItem('userNasihatler') || '[]');
      storedUserUGC.push(yeniAni);
      localStorage.setItem('userNasihatler', JSON.stringify(storedUserUGC));

      katkiForm.reset();
      katkiForm.style.display = 'none';
      if (fileLbl) fileLbl.innerText = "📷 Fotoğraf Seç (İsteğe Bağlı)";
      successMsg.classList.add('active');
    });
  }

});
