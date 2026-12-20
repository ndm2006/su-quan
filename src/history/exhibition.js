import { byEvent, byPair, byPerson, byPlace, byStory, comparisonPhoto, pathFor } from './catalog.js';
import { credit, escape as e, media, photoMarkup, placeButton } from './components.js';

const place = byPlace['van-mieu'];
const then = place.archive;
const now = comparisonPhoto(place);
const pair = byPair[place.id];
const teacher = byPerson['chu-van-an'].photo;
const milestones = ['dung-van-mieu', 'quoc-tu-giam', 'chu-van-an-day-hoc', 'bia-tien-si'].map(id => byEvent[id]);

const caption = (date, photo) => `<span>${date ? `<strong>${e(date)}</strong> · ` : ''}${e(photo.caption ?? photo.description)}
  <span class="sq-photo-credit">${credit(photo)}</span></span>`;
const milestoneText = event => `<h3>${e(event.name)}</h3><p>${e(event.summary)}</p>`;
const arrow = '<span aria-hidden="true" class="sq-exhibit-arrow">↗</span>';

export function home() {
  const feature = byStory['qua-cau-long-bien'];
  return `<div class="sq-exhibition">
    <div class="sq-exhibit-main">
      <div class="sq-exhibit-grid sq-wrap">
        <section class="sq-exhibit-intro" data-exhibit-section="intro">
          <p class="sq-exhibit-kicker">Hà Nội · Văn Miếu – Quốc Tử Giám</p>
          <h1>Lịch sử chưa bao giờ ở xa&nbsp;bạn.</h1>
          <p class="sq-exhibit-lead">Từ một tấm bưu thiếp cũ, nhìn lại Văn Miếu và câu chuyện học hành của nhiều thế hệ.</p>
          <a class="sq-exhibit-action" href="#xua-va-nay" data-exhibit-jump>Khám phá Văn Miếu <span aria-hidden="true">↓</span></a>
        </section>
        <figure class="sq-exhibit-mobile-postcard">
          ${photoMarkup(then, 'Mặt trước Văn Miếu Môn', '', 'eager')}
          <figcaption>${caption(pair.then, then)}</figcaption>
        </figure>
        <section class="sq-exhibit-compare" data-exhibit-section="compare" aria-labelledby="xua-va-nay">
          <h2 id="xua-va-nay" tabindex="-1">Xưa và nay</h2>
          <p class="sq-exhibit-lead">Nhìn mặt trước Văn Miếu Môn trên bưu thiếp đầu thế kỷ XX và trong ảnh chụp năm 2014.</p>
          <p class="sq-exhibit-lead">Hai nửa của một bức ảnh ghép, với niên đại và nguồn tư liệu ở ngay dưới ảnh.</p>
        </section>
        <div class="sq-exhibit-rail">
          <figure class="sq-exhibit-stage" data-exhibit-scene="intro">
            <div class="sq-exhibit-frame">
              ${photoMarkup(then, 'Mặt trước Văn Miếu Môn trên bưu thiếp', 'sq-exhibit-then', 'eager')}
              <img class="sq-exhibit-composite" data-src="/media/comparisons/van-mieu.jpg" alt="Văn Miếu Môn đầu thế kỷ XX và năm 2014" width="1600" height="900" decoding="async" hidden>
              <img class="sq-exhibit-teacher" data-src="${e(media(teacher.file))}" alt="${e(teacher.description)}" decoding="async" hidden>
            </div>
            <figcaption class="sq-exhibit-caption" aria-live="polite">
              <span data-caption="then">${caption(pair.then, then)}</span>
              <span data-caption="now" hidden>${caption(pair.now, now)}</span>
              <span data-caption="teacher" hidden>${caption('', teacher)}</span>
            </figcaption>
          </figure>
        </div>
        <section class="sq-exhibit-timeline" data-exhibit-section="timeline" aria-labelledby="chuyen-van-mieu">
          <h2 id="chuyen-van-mieu" tabindex="-1">Câu chuyện Văn Miếu</h2>
          <div class="sq-exhibit-years" role="group" aria-label="Chọn mốc lịch sử">
            ${milestones.map((event, index) => `<button type="button" data-milestone="${index}" aria-pressed="${index === 0}" aria-controls="sq-exhibit-milestone">${e(event.date)}</button>`).join('')}
          </div>
          <div class="sq-exhibit-milestone" id="sq-exhibit-milestone" aria-live="polite">${milestoneText(milestones[0])}</div>
          <figure class="sq-exhibit-mobile-evidence">
            <div class="sq-exhibit-evidence-frame">
              ${photoMarkup(then, 'Văn Miếu trên bưu thiếp', 'sq-exhibit-mobile-then')}
              <img data-src="${e(media(teacher.file))}" alt="${e(teacher.description)}" decoding="async" hidden>
            </div>
            <figcaption><span>${caption(pair.then, then)}</span><span hidden>${caption('', teacher)}</span></figcaption>
          </figure>
          <div class="sq-exhibit-links">
            <a class="sq-exhibit-action" href="/ho-so/dia-danh/van-mieu">Đọc câu chuyện đầy đủ ↗</a>
            ${placeButton(place.id, 'Đọc hồ sơ', 'general', 'sq-exhibit-action')}
            <a href="/quanh-ta/?vi-tri=${place.id}">Xem trên bản đồ ${arrow}</a>
          </div>
        </section>
      </div>
    </div>
    <section class="sq-exhibit-discover sq-wrap" aria-labelledby="kham-pha-tiep">
      <h2 id="kham-pha-tiep" tabindex="-1">Khám phá tiếp</h2>
      <a class="sq-exhibit-feature" href="${pathFor.stories(feature.id)}">
        <figure>${photoMarkup(byPlace[feature.cover].photo, 'Cầu Long Biên')}</figure>
        <div><p class="sq-exhibit-kicker">Chuyện lịch sử</p><h3>${e(feature.title)}</h3><p>${e(feature.intro)}</p>${arrow}</div>
      </a>
      <div class="sq-exhibit-entries">
        ${[
          ['/quanh-ta/?lop=duong', 'Chuyện kể từ tên đường', 'Chọn một tuyến phố để tìm hiểu người được đặt tên.', 'ngoc-son'],
          ['/nhan-vat', 'Nhân vật', 'Tìm hiểu những người đã để lại dấu ấn trong lịch sử Việt Nam.', 'van-mieu'],
          ['/xua-va-nay#doisong', 'Đời sống qua các thế hệ', 'Đọc chuyện học hành, đi lại và sinh hoạt qua những địa điểm quen thuộc.', 'nha-hat'],
        ].map(([href, title, detail, id]) => `<a href="${href}"><figure>${photoMarkup(byPlace[id].photo, '')}</figure>
          <h3>${e(title)} ${arrow}</h3><p>${e(detail)}</p></a>`).join('')}
      </div>
    </section>
  </div>`;
}

export function bindExhibition(root) {
  const stage = root.querySelector('.sq-exhibit-stage');
  const archival = stage.querySelector('.sq-exhibit-then');
  const modern = stage.querySelector('.sq-exhibit-composite');
  const teacherImage = stage.querySelector('.sq-exhibit-teacher');
  const mobileEvidence = root.querySelector('.sq-exhibit-mobile-evidence');
  const mobileTeacher = mobileEvidence.querySelector('[data-src]');
  const [mobileThen] = mobileEvidence.querySelectorAll('img');
  const [mobileThenCaption, mobileTeacherCaption] = mobileEvidence.querySelector('figcaption').children;
  const captions = Object.fromEntries([...stage.querySelectorAll('[data-caption]')].map(el => [el.dataset.caption, el]));
  const scenes = [...root.querySelectorAll('[data-exhibit-section]')];
  const wide = matchMedia('(min-width: 901px)');
  const pending = new WeakMap();
  let milestone = 0;
  let latestMilestone = 0;
  let showTeacher = false;
  let selectedScene;

  function load(image) {
    if (image.naturalWidth) return Promise.resolve();
    if (pending.has(image)) return pending.get(image);
    image.src = image.dataset.src;
    const decoded = image.decode().catch(error => {
      pending.delete(image);
      image.removeAttribute('src');
      throw error;
    });
    pending.set(image, decoded);
    return decoded;
  }

  function updateFrame(scene = stage.dataset.exhibitScene) {
    const comparing = scene === 'compare';
    const teaching = scene === 'timeline' && showTeacher;
    stage.dataset.exhibitScene = scene;
    modern.hidden = !comparing || !modern.naturalWidth;
    archival.hidden = teaching || (comparing && Boolean(modern.naturalWidth));
    teacherImage.hidden = !teaching;
    captions.then.hidden = teaching;
    captions.now.hidden = !comparing || !modern.naturalWidth;
    captions.teacher.hidden = !teaching;
    mobileTeacher.hidden = !showTeacher;
    mobileThen.hidden = showTeacher;
    mobileTeacherCaption.hidden = !showTeacher;
    mobileThenCaption.hidden = showTeacher;
  }

  async function showMilestone(index) {
    milestone = index;
    selectedScene = 'timeline';
    const request = ++latestMilestone;
    const buttons = root.querySelectorAll('[data-milestone]');
    for (const button of buttons) button.setAttribute('aria-pressed', String(Number(button.dataset.milestone) === index));
    root.querySelector('#sq-exhibit-milestone').innerHTML = milestoneText(milestones[index]);
    showTeacher = false;
    updateFrame(wide.matches ? 'timeline' : 'compare');
    if (index !== 2) return;
    try {
      await Promise.all([load(teacherImage), load(mobileTeacher)]);
      if (request !== latestMilestone || milestone !== 2) return;
      showTeacher = true;
      updateFrame();
    } catch { /* The credited postcard stays in view if the additional image cannot load. */ }
  }

  function updateScene() {
    if (!root.isConnected || root.closest('[hidden]')) return;
    let scene = 'compare';
    if (wide.matches) {
      const readingLine = innerHeight * .52;
      scene = scenes[0].dataset.exhibitSection;
      for (const section of scenes) {
        if (section.getBoundingClientRect().top <= readingLine) scene = section.dataset.exhibitSection;
      }
      if (selectedScene) {
        const selected = scenes.find(section => section.dataset.exhibitSection === selectedScene).getBoundingClientRect();
        if (selected.top >= innerHeight || selected.bottom < 75) selectedScene = undefined;
        else if (selected.top > readingLine && (scene === 'intro' || selectedScene === 'timeline')) scene = selectedScene;
      }
    }
    if (stage.dataset.exhibitScene !== scene) updateFrame(scene);
  }

  root.addEventListener('click', event => {
    const date = event.target.closest('[data-milestone]');
    const jump = event.target.closest('[data-exhibit-jump]');
    if (date) showMilestone(Number(date.dataset.milestone));
    if (jump && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      history.replaceState({ ...history.state, sqScroll: window.scrollY }, '');
      history.pushState(null, '', jump.hash);
      const heading = root.querySelector('#xua-va-nay');
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  });
  let frame;
  function scheduleScene() {
    if (frame || root.closest('[hidden]') || !root.isConnected) return;
    frame = requestAnimationFrame(() => { frame = undefined; updateScene(); });
  }
  window.addEventListener('scroll', scheduleScene, { passive: true });
  window.addEventListener('resize', scheduleScene);
  const prepare = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    load(modern).then(() => updateFrame()).catch(() => {});
    prepare.disconnect();
  }, { rootMargin: '240px' });
  prepare.observe(scenes[1]);
  updateScene();
  return scheduleScene;
}
