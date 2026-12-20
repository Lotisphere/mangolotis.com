/* 春笺 · 阅读页（只读版）：只读取 data/book.json 和已发布章节的 txt */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var book = null, cur = -1;
  var KEY_LAST = "haru-novel-last", KEY_INDENT = "haru-novel-indent";

  function fmt(n) { return String(n || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  function setDrawer(open) {
    $("drawer").classList.toggle("open", open);
    $("drawer").setAttribute("aria-hidden", open ? "false" : "true");
    $("drawerMask").hidden = !open;
  }

  function renderList() {
    var ol = $("listPublished");
    ol.innerHTML = "";
    if (!book.chapters.length) {
      var li0 = document.createElement("li");
      li0.className = "ch-empty";
      li0.textContent = "还没有发布的章节。";
      ol.appendChild(li0);
      return;
    }
    book.chapters.forEach(function (ch, i) {
      var li = document.createElement("li");
      if (i === cur) li.className = "active";
      var no = document.createElement("span"); no.className = "ch-no"; no.textContent = ch.no;
      var name = document.createElement("span"); name.className = "ch-name"; name.textContent = ch.title;
      var words = document.createElement("span"); words.className = "ch-words"; words.textContent = fmt(ch.words) + " 字";
      li.appendChild(no); li.appendChild(name); li.appendChild(words);
      li.addEventListener("click", function () { open(i, true); setDrawer(false); });
      ol.appendChild(li);
    });
  }

  function open(i, push) {
    if (!book.chapters[i]) return;
    cur = i;
    var ch = book.chapters[i];
    $("chapterLabel").textContent = "第 " + ch.no + " 章";
    $("chTitle").textContent = ch.title;
    $("countChapter").textContent = fmt(ch.words) + " 字";
    document.title = "第" + ch.no + "章 " + ch.title + " · " + book.title;
    var body = $("body");
    body.innerHTML = '<p class="loading">正在翻页……</p>';
    $("pager").hidden = true; $("endNote").hidden = true;
    try { localStorage.setItem(KEY_LAST, String(ch.no)); } catch (e) {}
    if (push) history.replaceState(null, "", "#" + ch.no);
    renderList();
    window.scrollTo(0, 0);

    fetch(ch.file + "?v=" + (ch.updated || ""))
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (text) {
        if (cur !== i) return;
        body.innerHTML = "";
        text.replace(/\r/g, "").split("\n").forEach(function (line) {
          if (!line.trim()) return;
          var p = document.createElement("p");
          p.textContent = line;
          body.appendChild(p);
        });
        $("btnPrev").disabled = i === 0;
        $("btnNext").disabled = i === book.chapters.length - 1;
        $("pager").hidden = book.chapters.length < 2;
        if (i === book.chapters.length - 1) {
          $("endNote").textContent = "—— 已经读到最新一章，下次更新见 ——";
          $("endNote").hidden = false;
        }
      })
      .catch(function () {
        if (cur !== i) return;
        body.innerHTML = '<p class="empty">这一章没有读出来，刷新一下试试。</p>';
      });
  }

  function start(data) {
    book = data;
    book.chapters = book.chapters || [];
    $("bookTitle").textContent = book.title;
    $("drawerTitle").textContent = book.title;
    $("bookAuthor").textContent = book.author ? "作者：" + book.author : "";
    var total = book.chapters.reduce(function (s, c) { return s + (c.words || 0); }, 0);
    $("bookStats").textContent = book.chapters.length + " 章 · " + fmt(total) + " 字";
    if (book.cover) {
      var src = book.cover + "?v=" + (book.updated || "");
      $("coverImg").src = src; $("coverImg").hidden = false;
      $("tbCover").src = src; $("tbCover").hidden = false;
    }
    if (!book.chapters.length) {
      $("chTitle").textContent = book.title;
      $("body").innerHTML = '<p class="empty">还没有发布的章节，过几天再来看看吧。</p>';
      renderList();
      return;
    }
    var want = parseInt(location.hash.slice(1), 10);
    if (!want) { try { want = parseInt(localStorage.getItem(KEY_LAST), 10); } catch (e) {} }
    var idx = 0;
    book.chapters.forEach(function (c, i) { if (c.no === want) idx = i; });
    open(idx, false);
  }

  $("btnChapters").addEventListener("click", function () { setDrawer(!$("drawer").classList.contains("open")); });
  $("drawerMask").addEventListener("click", function () { setDrawer(false); });
  $("tbCover").addEventListener("click", function () { setDrawer(true); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setDrawer(false);
    if (!book || e.target.tagName === "INPUT") return;
    if (e.key === "ArrowLeft") open(cur - 1, true);
    if (e.key === "ArrowRight") open(cur + 1, true);
  });
  $("btnPrev").addEventListener("click", function () { open(cur - 1, true); });
  $("btnNext").addEventListener("click", function () { open(cur + 1, true); });
  window.addEventListener("hashchange", function () {
    var n = parseInt(location.hash.slice(1), 10);
    if (!book || !n) return;
    book.chapters.forEach(function (c, i) { if (c.no === n && i !== cur) open(i, false); });
  });

  var indent = false;
  try { indent = localStorage.getItem(KEY_INDENT) === "1"; } catch (e) {}
  $("optIndent").checked = indent;
  $("body").classList.toggle("indent", indent);
  $("optIndent").addEventListener("change", function () {
    $("body").classList.toggle("indent", this.checked);
    try { localStorage.setItem(KEY_INDENT, this.checked ? "1" : "0"); } catch (e) {}
  });

  fetch("data/book.json?v=" + Date.now())
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start)
    .catch(function () {
      $("chTitle").textContent = "书稿没有读出来";
      $("body").innerHTML = '<p class="empty">刷新一下试试。</p>';
    });
})();
