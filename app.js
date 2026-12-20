const GITHUB_USER = 'aktastarik';
const EXCLUDED_REPOS = new Set([GITHUB_USER.toLowerCase(), `${GITHUB_USER.toLowerCase()}.github.io`]);
const FEATURED_REPOS = new Set(['grok-voice-mcp-studio']);

const LANG_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572a5',
  Kotlin: '#a97bff',
  Go: '#00add8',
  Rust: '#dea584',
  PHP: '#4f5d95',
  HTML: '#e34c26',
  CSS: '#563d7c',
};

const DEFAULT_TWITTER = 'kiratsatka';

const FALLBACK_PROFILE = {
  name: 'Tarık Aktaş',
  login: GITHUB_USER,
  bio: 'Building real-time AI voice tools, Remote MCP workflows, and practical open-source developer utilities.',
  avatar_url: 'https://avatars.githubusercontent.com/u/206106837?v=4',
  html_url: `https://github.com/${GITHUB_USER}`,
  public_repos: 23,
  followers: 0,
  twitter_username: DEFAULT_TWITTER,
};

let allRepos = [];
let currentFilter = 'all';
let searchQuery = '';

const el = {
  name: document.getElementById('profile-name'),
  bio: document.getElementById('profile-bio'),
  avatar: document.getElementById('profile-avatar'),
  github: document.getElementById('profile-github'),
  twitter: document.getElementById('profile-twitter'),
  statRepos: document.getElementById('stat-repos'),
  statStars: document.getElementById('stat-stars'),
  statFollowers: document.getElementById('stat-followers'),
  apiStatus: document.getElementById('api-status'),
  grid: document.getElementById('repo-grid'),
  search: document.getElementById('repo-search'),
  year: document.getElementById('year'),
};

if (el.year) el.year.textContent = String(new Date().getFullYear());

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso));
  } catch {
    return '';
  }
}

function applyProfile(profile) {
  if (el.name) el.name.textContent = profile.name || profile.login;
  if (el.bio && profile.bio) el.bio.textContent = profile.bio;
  if (el.avatar && profile.avatar_url) el.avatar.src = profile.avatar_url;
  if (el.github && profile.html_url) el.github.href = profile.html_url;
  if (el.statRepos) el.statRepos.textContent = String(profile.public_repos ?? '—');
  if (el.statFollowers) el.statFollowers.textContent = String(profile.followers ?? 0);

  const twitterHandle = profile.twitter_username || DEFAULT_TWITTER;
  if (el.twitter && twitterHandle) {
    el.twitter.href = `https://x.com/${twitterHandle}`;
    el.twitter.textContent = `@${twitterHandle} on X ↗`;
    el.twitter.classList.remove('hidden');
  }
}

function sortRepos(repos) {
  return [...repos].sort((a, b) => {
    const aFeatured = FEATURED_REPOS.has(a.name.toLowerCase()) ? 1 : 0;
    const bFeatured = FEATURED_REPOS.has(b.name.toLowerCase()) ? 1 : 0;
    if (aFeatured !== bFeatured) return bFeatured - aFeatured;
    if (a.fork !== b.fork) return a.fork ? 1 : -1;
    if (b.stargazers_count !== a.stargazers_count) return b.stargazers_count - a.stargazers_count;
    return new Date(b.pushed_at || b.updated_at).getTime() - new Date(a.pushed_at || a.updated_at).getTime();
  });
}

function createRepoCard(repo) {
  const card = document.createElement('article');
  const isFeatured = FEATURED_REPOS.has(repo.name.toLowerCase());
  card.className = `repo-card${isFeatured ? ' featured' : ''}`;

  const head = document.createElement('div');
  head.className = 'repo-head';

  const title = document.createElement('a');
  title.className = 'repo-title';
  title.href = repo.html_url;
  title.target = '_blank';
  title.rel = 'noopener noreferrer';
  title.textContent = repo.name;

  const pill = document.createElement('span');
  pill.className = `pill${repo.fork ? '' : ' pill-original'}`;
  pill.textContent = isFeatured ? 'Featured' : repo.fork ? 'Fork' : 'Original';

  head.append(title, pill);

  const desc = document.createElement('p');
  desc.className = 'repo-desc';
  desc.textContent = repo.description || 'Open-source repository on GitHub.';

  const meta = document.createElement('div');
  meta.className = 'repo-meta';

  if (repo.language) {
    const lang = document.createElement('span');
    lang.className = 'lang-badge';
    const dot = document.createElement('span');
    dot.className = 'lang-dot';
    dot.style.background = LANG_COLORS[repo.language] || '#71717a';
    lang.append(dot, document.createTextNode(repo.language));
    meta.append(lang);
  }

  const stars = document.createElement('span');
  stars.textContent = `★ ${repo.stargazers_count ?? 0}`;
  meta.append(stars);

  const updated = formatDate(repo.pushed_at || repo.updated_at);
  if (updated) {
    const dateEl = document.createElement('span');
    dateEl.textContent = `Updated ${updated}`;
    meta.append(dateEl);
  }

  const links = document.createElement('div');
  links.className = 'repo-links';

  const sourceLink = document.createElement('a');
  sourceLink.className = 'repo-link';
  sourceLink.href = repo.html_url;
  sourceLink.target = '_blank';
  sourceLink.rel = 'noopener noreferrer';
  sourceLink.textContent = 'Source ↗';
  links.append(sourceLink);

  if (repo.homepage) {
    const demoLink = document.createElement('a');
    demoLink.className = 'repo-link';
    demoLink.href = repo.homepage;
    demoLink.target = '_blank';
    demoLink.rel = 'noopener noreferrer';
    demoLink.textContent = 'Live Demo ↗';
    links.append(demoLink);
  }

  card.append(head, desc, meta, links);
  return card;
}

function renderRepos() {
  if (!el.grid) return;
  const q = searchQuery.trim().toLowerCase();
  const filtered = allRepos.filter((repo) => {
    if (currentFilter === 'original' && repo.fork) return false;
    if (currentFilter === 'forks' && !repo.fork) return false;
    if (!q) return true;
    const hay = `${repo.name} ${repo.description || ''} ${repo.language || ''}`.toLowerCase();
    return hay.includes(q);
  });

  el.grid.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No repositories match the current filter.';
    el.grid.append(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const repo of filtered) {
    frag.append(createRepoCard(repo));
  }
  el.grid.append(frag);
}

async function loadGitHubData() {
  const headers = { Accept: 'application/vnd.github+json' };
  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GITHUB_USER}`, { headers }),
      fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`, { headers }),
    ]);

    if (!userRes.ok || !reposRes.ok) {
      throw new Error(`GitHub API HTTP ${userRes.status}/${reposRes.status}`);
    }

    const [profile, repos] = await Promise.all([userRes.json(), reposRes.json()]);
    applyProfile(profile);

    const visibleRepos = repos.filter((r) => !r.archived && !EXCLUDED_REPOS.has(r.name.toLowerCase()));
    allRepos = sortRepos(visibleRepos);

    const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
    if (el.statStars) el.statStars.textContent = String(totalStars);
    if (el.apiStatus) {
      el.apiStatus.textContent = `Live GitHub API · ${allRepos.length} repositories loaded`;
    }

    renderRepos();
  } catch {
    applyProfile(FALLBACK_PROFILE);
    if (el.statStars) el.statStars.textContent = '0';
    if (el.apiStatus) {
      el.apiStatus.textContent = 'GitHub API temporarily rate-limited. Visit GitHub profile directly.';
    }
    if (el.grid) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = 'Unable to load repositories right now. <a class="repo-link" href="https://github.com/aktastarik?tab=repositories" target="_blank" rel="noopener noreferrer">Browse repositories on GitHub ↗</a>';
      el.grid.replaceChildren(empty);
    }
  }
}

document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter || 'all';
    document.querySelectorAll('.tab').forEach((t) => {
      const active = t === btn;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    renderRepos();
  });
});

el.search?.addEventListener('input', (event) => {
  searchQuery = event.target.value || '';
  renderRepos();
});

loadGitHubData();
