(() => {
  'use strict';

  const STORAGE_KEY = 'blueLilyListingLaunchStudio.v1';
  const factKeys = ['address', 'suburb', 'city', 'province', 'titleType', 'price', 'bedrooms', 'bathrooms', 'parking', 'features', 'launchDate', 'objective'];
  const missingRules = [
    ['address', 'Confirm the property address or approved public address wording.'],
    ['suburb', 'Capture the estate, complex or suburb.'],
    ['city', 'Capture the town or city.'],
    ['province', 'Select the province.'],
    ['titleType', 'Confirm the property type and title.'],
    ['price', 'Enter the seller-approved asking price.'],
    ['bedrooms', 'Confirm the number of bedrooms.'],
    ['bathrooms', 'Confirm the number of bathrooms.'],
    ['parking', 'Confirm the parking or garage description.'],
    ['features', 'Record the verified standout features.'],
    ['rates', 'Confirm rates and taxes or mark as unknown.'],
    ['ratesSource', 'Record the source and date for rates and taxes.'],
    ['levy', 'Confirm levy/HOA/body corporate cost or mark as not applicable/unknown.'],
    ['levySource', 'Record the source and date for levies or mark as not applicable.'],
    ['launchDate', 'Set a proposed launch date.'],
    ['objective', 'Select the primary marketing objective.']
  ];
  const checklistItems = [
    ['sellerMandate', 'Seller and mandate', 'Mandate accepted; advertising authority and seller privacy instructions confirmed.'],
    ['mandatoryDisclosure', 'Mandatory disclosure', 'Completed/signed disclosure process and distribution requirement confirmed.'],
    ['ffcIdentity', 'FFC / identity', 'Practitioner and agency advertising or registration details checked per office policy.'],
    ['propertyFacts', 'Property facts', 'Bedroom, bathroom, parking, sizes, features and utilities wording verified.'],
    ['costs', 'Costs', 'Rates, levy, HOA/body corporate or special levy wording supported and dated.'],
    ['locationClaims', 'Location claims', 'Amenities, routes and any school references checked against current sources.'],
    ['financialClaims', 'Financial claims', 'Any transfer-duty or buyer-cost wording checked against a current SARS source.'],
    ['leadCapture', 'Lead capture', 'POPIA lawful-basis, privacy notice, storage and opt-out process checked.'],
    ['contentApproval', 'Content approval', 'Seller and office/principal approval completed where required.']
  ];
  const taskBlueprint = [
    { offset: -3, timing: '-3 to -1', phase: 'Prepare', action: 'Fact verification; disclosures; photos/video; positioning and approvals.', evidence: 'Approved launch pack' },
    { offset: 0, timing: 'Day 0', phase: 'Launch', action: 'Portal listing; database release; social reveal; qualified enquiry response plan.', evidence: 'Launch links and log' },
    { offset: 1, timing: 'Day 1', phase: 'Feature', action: 'Carousel or reel showing the strongest verified lifestyle differentiator.', evidence: 'Engagement and leads' },
    { offset: 2, timing: 'Day 2', phase: 'Local value', action: 'Verified amenity or convenience content tied to buyer needs.', evidence: 'Source record' },
    { offset: 3, timing: 'Day 3', phase: 'Neighbour farming', action: 'Approved just-listed message or neighbour invite, POPIA reviewed.', evidence: 'Homeowner interest' },
    { offset: 4, timing: 'Day 4-5', phase: 'Viewing drive', action: 'Private-viewing or show-day CTA and follow-up to active enquiries.', evidence: 'Bookings' },
    { offset: 6, timing: 'Day 6', phase: 'Feedback', action: 'First seller update: enquiries, viewings, buyer feedback and adjustments.', evidence: 'Seller report' },
    { offset: 7, timing: 'Day 7-9', phase: 'Retarget', action: 'New hook or feature format based on actual response.', evidence: 'Adjusted content' },
    { offset: 10, timing: 'Day 10-12', phase: 'Conversion', action: 'Follow up warm leads; finance readiness; second viewing requests.', evidence: 'Offer opportunity' },
    { offset: 13, timing: 'Day 13-14', phase: 'Review', action: 'Campaign summary, pricing or positioning recommendation and next cycle.', evidence: 'Decision meeting' }
  ];
  const riskPatterns = [
    { pattern: /\bsafe(st)?\b|crime[- ]?free|zero crime/gi, reason: 'Avoid broad safety or crime claims. Describe only verified security or access-control features.' },
    { pattern: /top school|best school|excellent school|guaranteed admission|catchment/gi, reason: 'School quality, admission or catchment wording requires current authoritative verification.' },
    { pattern: /minutes? from|walking distance|quick commute|close to everything/gi, reason: 'Proximity and travel-time wording must be verified and carefully qualified.' },
    { pattern: /low lev(y|ies)|affordable levy|low rates/gi, reason: 'Cost comparisons require a confirmed current statement and objective basis.' },
    { pattern: /guaranteed return|high return|excellent investment|capital growth/gi, reason: 'Investment-return or future-value language requires evidence and may still be unsuitable for publication.' },
    { pattern: /full solar|off[- ]grid|no load shedding|energy independent/gi, reason: 'Solar or energy-performance claims require seller confirmation and system specifications.' },
    { pattern: /urgent|won't last|act now|once in a lifetime/gi, reason: 'Urgency language should not create misleading scarcity.' }
  ];

  function initialState() {
    return {
      listing: {
        listingRef: '', address: '', suburb: '', city: '', province: '', titleType: '', mandateType: '', price: '', launchDate: '', objective: '',
        bedrooms: '', bathrooms: '', parking: '', erfSize: '', floorArea: '', features: '', rates: '', ratesSource: '', levy: '', levySource: '',
        documents: [], media: [], agentName: '', agentContact: '', restrictions: '', unknownFacts: ''
      },
      sources: [],
      checklist: Object.fromEntries(checklistItems.map(([key]) => [key, false])),
      tasks: taskBlueprint.map((task, index) => ({ ...task, id: index, done: false, notes: '' })),
      leads: [],
      metrics: { weekEnding: '', portalEnquiries: '', socialEnquiries: '', qualifiedEnquiries: '', viewings: '', offers: '', actions: '', feedback: '', market: '', nextActions: '' },
      claimText: '', aiOutput: '', reportOutput: ''
    };
  }

  function loadState() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      const parsed = data ? JSON.parse(data) : initialState();
      const fresh = initialState();
      return {
        ...fresh,
        ...parsed,
        listing: { ...fresh.listing, ...(parsed.listing || {}) },
        metrics: { ...fresh.metrics, ...(parsed.metrics || {}) },
        checklist: { ...fresh.checklist, ...(parsed.checklist || {}) },
        tasks: Array.isArray(parsed.tasks) && parsed.tasks.length === taskBlueprint.length ? parsed.tasks : fresh.tasks,
        sources: Array.isArray(parsed.sources) ? parsed.sources : [],
        leads: Array.isArray(parsed.leads) ? parsed.leads : []
      };
    } catch (_error) {
      return initialState();
    }
  }

  let state = loadState();
  let toastTimer;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const escapeText = (value) => String(value ?? '').trim();
  const display = (value, fallback = 'unknown - verify before publishing') => escapeText(value) || fallback;
  const formatPrice = (value) => value ? new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 }).format(Number(value)) : 'unknown - verify before publishing';
  const today = () => new Date().toISOString().slice(0, 10);
  const slug = (value) => (value || 'listing-project').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  function toast(message) {
    const node = $('#toast');
    node.textContent = message;
    node.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('visible'), 2500);
  }

  function saveState(message = '') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    $('#saveStatus').textContent = 'Saved locally';
    if (message) toast(message);
    refreshDashboard();
  }

  function navigate(viewName) {
    $$('.view').forEach(view => view.classList.toggle('active', view.dataset.view === viewName));
    $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.viewTarget === viewName));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (viewName === 'verification') renderVerification();
    if (viewName === 'prompt') buildPrompt();
    if (viewName === 'launch') renderLaunch();
    if (viewName === 'report') renderReportArea();
  }

  function bindNavigation() {
    $$('.nav-item').forEach(button => button.addEventListener('click', () => navigate(button.dataset.viewTarget)));
    $$('[data-go]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.go)));
  }

  function populateForm() {
    $$('[data-field]').forEach(input => {
      input.value = state.listing[input.dataset.field] ?? '';
      input.addEventListener('input', () => {
        state.listing[input.dataset.field] = input.value;
        if (input.dataset.field === 'launchDate') renderLaunch();
        saveState();
      });
      input.addEventListener('change', () => {
        state.listing[input.dataset.field] = input.value;
        if (input.dataset.field === 'launchDate') renderLaunch();
        saveState();
      });
    });
    $$('[data-array]').forEach(input => {
      input.checked = (state.listing[input.dataset.array] || []).includes(input.value);
      input.addEventListener('change', () => {
        const key = input.dataset.array;
        const set = new Set(state.listing[key] || []);
        if (input.checked) set.add(input.value); else set.delete(input.value);
        state.listing[key] = Array.from(set);
        saveState();
      });
    });
    $$('[data-metric]').forEach(input => {
      input.value = state.metrics[input.dataset.metric] ?? '';
      input.addEventListener('input', () => {
        state.metrics[input.dataset.metric] = input.value;
        saveState();
      });
      input.addEventListener('change', () => {
        state.metrics[input.dataset.metric] = input.value;
        saveState();
      });
    });
    $('#claimText').value = state.claimText || '';
    $('#claimText').addEventListener('input', (event) => {
      state.claimText = event.target.value;
      saveState();
    });
  }

  function sourcePackCount() {
    return factKeys.reduce((count, key) => count + Boolean(escapeText(state.listing[key])), 0);
  }

  function refreshDashboard() {
    const factCount = sourcePackCount();
    const checkCount = Object.values(state.checklist).filter(Boolean).length;
    const taskCount = state.tasks.filter(task => task.done).length;
    const totalProgress = Math.round(((factCount / factKeys.length) * 35) + ((checkCount / checklistItems.length) * 35) + ((taskCount / taskBlueprint.length) * 30));
    const location = [state.listing.suburb, state.listing.city].filter(Boolean).join(', ');
    $('#sidebarListingName').textContent = state.listing.listingRef || state.listing.address || 'New listing project';
    $('#sidebarLocation').textContent = location || 'Complete your source pack';
    $('#statFacts').textContent = `${factCount} / ${factKeys.length}`;
    $('#statChecks').textContent = `${checkCount} / ${checklistItems.length}`;
    $('#statTasks').textContent = `${taskCount} / ${taskBlueprint.length}`;
    $('#statLeads').textContent = state.leads.length;
    $('#progressPercentage').textContent = `${totalProgress}%`;
    $('#progressRing').style.setProperty('--progress', `${totalProgress}%`);
    $('#progressMessage').textContent = totalProgress < 35 ? 'Start by completing the verified listing fact pack.' : totalProgress < 70 ? 'Continue verification and approve claims before publishing.' : totalProgress < 100 ? 'Track execution and prepare seller feedback.' : 'Campaign workflow complete and recorded.';
  }

  function getMissingFacts() {
    return missingRules.filter(([key]) => !escapeText(state.listing[key])).map(([, message]) => message);
  }

  function renderVerification() {
    const missing = getMissingFacts();
    const list = $('#missingFactsList');
    list.innerHTML = '';
    if (!missing.length) {
      const li = document.createElement('li');
      li.className = 'ok';
      li.textContent = 'All core fact fields have entries. Check sources and seller approval before publication.';
      list.appendChild(li);
    } else {
      missing.forEach(text => {
        const li = document.createElement('li');
        li.textContent = text;
        list.appendChild(li);
      });
    }
    $('#missingCount').textContent = `${missing.length} item${missing.length === 1 ? '' : 's'}`;
    renderSourceRows();
    renderChecklist();
    scanClaims(false);
  }

  function renderChecklist() {
    const container = $('#complianceChecklist');
    container.innerHTML = '';
    checklistItems.forEach(([key, title, explanation]) => {
      const item = document.createElement('div');
      item.className = 'check-item';
      item.innerHTML = `<input type="checkbox" id="check-${key}" ${state.checklist[key] ? 'checked' : ''}><label for="check-${key}"><strong>${title}</strong>${explanation}</label>`;
      $('input', item).addEventListener('change', (event) => {
        state.checklist[key] = event.target.checked;
        saveState();
        renderChecklist();
      });
      container.appendChild(item);
    });
    const count = Object.values(state.checklist).filter(Boolean).length;
    $('#checkCount').textContent = `${count} / ${checklistItems.length} cleared`;
  }

  function scanClaims(showToast = true) {
    const text = state.claimText || '';
    const container = $('#claimResults');
    container.innerHTML = '';
    if (!text.trim()) {
      const li = document.createElement('li');
      li.textContent = 'No wording pasted for screening.';
      container.appendChild(li);
      return;
    }
    const findings = riskPatterns.filter(item => {
      item.pattern.lastIndex = 0;
      return item.pattern.test(text);
    });
    if (!findings.length) {
      const li = document.createElement('li');
      li.className = 'ok';
      li.textContent = 'No built-in risk phrases detected. Manual fact verification is still required.';
      container.appendChild(li);
    } else {
      findings.forEach(item => {
        const li = document.createElement('li');
        li.textContent = item.reason;
        container.appendChild(li);
      });
    }
    if (showToast) toast(`${findings.length} wording risk${findings.length === 1 ? '' : 's'} flagged.`);
  }

  function renderSourceRows() {
    const body = $('#sourceRows');
    body.innerHTML = '';
    if (!state.sources.length) {
      state.sources.push({ claim: '', source: '', accessed: today(), status: 'To verify' });
    }
    state.sources.forEach((row, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><input type="text" data-source-field="claim" value="${htmlValue(row.claim)}" placeholder="e.g. Rates and taxes"></td>
        <td><input type="text" data-source-field="source" value="${htmlValue(row.source)}" placeholder="Document / official source"></td>
        <td><input type="date" data-source-field="accessed" value="${htmlValue(row.accessed)}"></td>
        <td><select data-source-field="status"><option${row.status === 'To verify' ? ' selected' : ''}>To verify</option><option${row.status === 'Verified' ? ' selected' : ''}>Verified</option><option${row.status === 'Do not publish' ? ' selected' : ''}>Do not publish</option></select></td>
        <td><button class="icon-btn" aria-label="Remove source row">Remove</button></td>`;
      $$('[data-source-field]', tr).forEach(control => control.addEventListener('change', () => {
        state.sources[index][control.dataset.sourceField] = control.value;
        saveState();
      }));
      $('.icon-btn', tr).addEventListener('click', () => {
        state.sources.splice(index, 1);
        saveState();
        renderSourceRows();
      });
      body.appendChild(tr);
    });
  }

  function htmlValue(value) {
    return String(value || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function verifiedSourceLines() {
    const rows = state.sources.filter(row => row.claim || row.source);
    return rows.length ? rows.map(row => `- ${display(row.claim, 'Claim not specified')}: ${display(row.source, 'Source required')} | Access date: ${display(row.accessed, 'record date')} | Status: ${display(row.status, 'To verify')}`).join('\n') : '- No source records added yet. Treat all non-supplied public claims as unverified.';
  }

  function listingFactPack() {
    const l = state.listing;
    return [
      `Property address: ${display(l.address)}`,
      `Suburb / estate / complex: ${display(l.suburb)}`,
      `Town or city and province: ${[l.city, l.province].filter(Boolean).join(', ') || 'unknown - verify before publishing'}`,
      `Property type and title: ${display(l.titleType)}`,
      `Mandate type: ${display(l.mandateType)}`,
      `Asking price: ${formatPrice(l.price)}`,
      `Bedrooms / bathrooms / parking: ${display(l.bedrooms)} / ${display(l.bathrooms)} / ${display(l.parking)}`,
      `Erf size / floor area: ${display(l.erfSize)} / ${display(l.floorArea)}`,
      `Rates and taxes: ${display(l.rates)} | Source: ${display(l.ratesSource)}`,
      `Levy / HOA / body corporate: ${display(l.levy)} | Source: ${display(l.levySource)}`,
      `Verified features: ${display(l.features)}`,
      `Documents received: ${(l.documents || []).join(', ') || 'none recorded'}`,
      `Media available: ${(l.media || []).join(', ') || 'none recorded'}`,
      `Launch date and objective: ${display(l.launchDate)} | ${display(l.objective)}`,
      `Seller privacy or advertising restrictions: ${display(l.restrictions, 'none recorded - confirm with seller')}`,
      `Additional information still to verify: ${display(l.unknownFacts, 'none listed - complete a final verification review')}`,
      `Practitioner details for CTA: ${display(l.agentName, 'insert approved practitioner name')} | ${display(l.agentContact, 'insert approved contact details')}`
    ].join('\n');
  }

  function truthRules() {
    return `NON-NEGOTIABLE TRUTH AND COMPLIANCE RULES
1. Do not invent property facts, seller information, costs, travel times, demographics, crime or safety claims, school ratings, catchment rights, investment returns, transfer costs or legal conclusions.
2. Separate VERIFIED FACTS, ASSUMPTIONS TO CONFIRM and RECOMMENDED RESEARCH.
3. Cite source names and access dates for any public information used. Prefer official or primary sources.
4. Use South African terminology: property practitioner, mandate, Offer to Purchase (OTP), rates and taxes, levies, full title, sectional title, HOA/body corporate, bond pre-qualification, transfer costs and mandatory disclosure form.
5. Do not publish a compliance-sensitive statement until approved. Include a pre-publication checklist referencing PPRA, POPIA and current SARS verification where relevant.
6. Define the likely buyer by needs and lifestyle requirements only, not sensitive personal characteristics.
7. Do not claim that an area is safe. Describe only verified security features supplied for the property or estate.`;
  }

  function promptInstruction(type) {
    const instructions = {
      master: `OUTPUT REQUIRED
A. Verification dashboard: verified facts, missing information, risky claims not to publish and sources required.
B. Positioning strategy: one campaign angle, one buyer-need profile, three motivations and three likely objections with accurate response wording.
C. Buyer-facing assets: portal headline options, portal description, short mobile description, WhatsApp enquiry response, social caption and reel hook ideas.
D. Fourteen-day launch plan: pre-launch, launch, viewing drive, follow-up and retargeting activities.
E. Neighbourhood farming plan: respectful homeowner outreach, just-listed communication, neighbour invite, post-campaign update and seller opportunity.
F. Seller communication: one-page campaign summary and a weekly feedback report template.
G. Compliance and approval checklist: facts to confirm, approvals, POPIA direct-marketing controls and mandatory disclosure / PPRA items.
End with the five most important actions before this listing goes live.`,
      portal: `OUTPUT REQUIRED: PORTAL LISTING COPY
Using only the verified facts and approved positioning statement you develop, write:
- five portal headline options, maximum 70 characters each;
- a complete Property24/Private Property-style description in South African English;
- a 120-word mobile-friendly version;
- twelve factual feature bullets; and
- one clear viewing call to action.
Do not introduce an unsourced fact. Put missing information in a final “Confirm before publishing” list.`,
      social: `OUTPUT REQUIRED: SOCIAL AND FOURTEEN-DAY LAUNCH CALENDAR
Create a fourteen-day content sequence. Include teaser post, launch reel, photo carousel, verified local-convenience post, feature spotlight, WhatsApp status, viewing invitation, seller-facing proof-of-work update and follow-up content. For each item provide day, format, hook, caption, call to action and source/approval requirement. Use no misleading scarcity or unverified location claims.`,
      farming: `OUTPUT REQUIRED: NEIGHBOURHOOD FARMING PLAN
Create a South African neighbourhood farming plan linked to this listing. Include a compliant just-listed homeowner message, a neighbour invitation to a show day or private viewing window, a post-campaign market update and a seller enquiry CTA. Flag all electronic direct-marketing activity requiring POPIA review and opt-out handling before execution.`,
      objections: `OUTPUT REQUIRED: BUYER OBJECTIONS AND ENQUIRY CONVERSION
Create buyer objection-response wording based only on supplied facts. Cover price, levy/rates concerns, location questions, condition or maintenance concerns, security questions and finance/bond readiness. Where the answer depends on documents, state exactly what must be confirmed.`,
      seller: `OUTPUT REQUIRED: SELLER REPORTING
Build a weekly seller marketing report template for this listing. Include activities completed, channels used, enquiry volume, qualified enquiries, viewings, buyer feedback themes, market response, recommended next actions and any fact or campaign changes needing seller approval. Do not manufacture performance figures.`,
      presentation: `OUTPUT REQUIRED: LISTING PRESENTATION ADD-ON
Turn the approved campaign concept into a one-page listing-presentation section for a seller appointment. Explain the target buyer need, positioning angle, launch phases, marketing channels, neighbour farming opportunity, reporting cadence and compliance safeguards. Keep wording client-friendly and suitable for a South African seller.`
    };
    return instructions[type] || instructions.master;
  }

  function buildPrompt() {
    const type = $('#promptType').value;
    const prompt = `BLUE LILY PROPERTIES | FROM LISTING TO LAUNCH\n\nROLE\nAct as a senior South African residential property marketing strategist working for a registered property practitioner. Turn a verified listing fact pack into a credible local marketing campaign that generates qualified buyer enquiries and creates future seller visibility.\n\n${truthRules()}\n\nLISTING FACT PACK\n${listingFactPack()}\n\nSOURCE REGISTER\n${verifiedSourceLines()}\n\nLOCATION RESEARCH RULE\nOnly use traceable current sources for neighbourhood information. Identify amenities, access routes, business nodes, verified school options and lifestyle conveniences only when supported. For demographics, rely on official Stats SA data or clearly state that granular data could not be verified.\n\n${promptInstruction(type)}\n\nFORMAT\nUse South African English. Use practical tables where useful. Clearly mark every claim requiring verification. End all public-facing draft copy with an internal reminder that it is subject to fact and compliance approval before publication.`;
    $('#promptOutput').value = prompt;
    return prompt;
  }

  function addDays(dateText, offset) {
    if (!dateText) return 'Set launch date';
    const date = new Date(`${dateText}T12:00:00`);
    date.setDate(date.getDate() + offset);
    return date.toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function renderLaunch() {
    const body = $('#launchRows');
    body.innerHTML = '';
    state.tasks.forEach((task, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><input type="checkbox" aria-label="Complete ${htmlValue(task.phase)}" ${task.done ? 'checked' : ''}></td>
        <td><strong>${htmlValue(task.timing)}</strong><br><small>${htmlValue(addDays(state.listing.launchDate, task.offset))}</small></td>
        <td>${htmlValue(task.phase)}</td>
        <td>${htmlValue(task.action)}</td>
        <td><textarea rows="2" placeholder="${htmlValue(task.evidence)}">${htmlValue(task.notes)}</textarea></td>`;
      $('input', tr).addEventListener('change', event => {
        state.tasks[index].done = event.target.checked;
        saveState();
      });
      $('textarea', tr).addEventListener('input', event => {
        state.tasks[index].notes = event.target.value;
        saveState();
      });
      body.appendChild(tr);
    });
  }

  function renderLeads() {
    const body = $('#leadRows');
    body.innerHTML = '';
    if (!state.leads.length) {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td colspan="6" class="muted">No lead records captured. Add a lead only where the approved data-handling process permits it.</td>';
      body.appendChild(tr);
      return;
    }
    state.leads.forEach((lead, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><input type="date" data-lead-field="date" value="${htmlValue(lead.date)}"></td>
        <td><input type="text" data-lead-field="name" value="${htmlValue(lead.name)}" placeholder="Lead name"></td>
        <td><select data-lead-field="source"><option${lead.source === 'Portal' ? ' selected' : ''}>Portal</option><option${lead.source === 'Social' ? ' selected' : ''}>Social</option><option${lead.source === 'Referral' ? ' selected' : ''}>Referral</option><option${lead.source === 'Neighbour' ? ' selected' : ''}>Neighbour</option><option${lead.source === 'Other' ? ' selected' : ''}>Other</option></select></td>
        <td><input type="text" data-lead-field="action" value="${htmlValue(lead.action)}" placeholder="Viewing / call / follow-up"></td>
        <td><input type="text" data-lead-field="consent" value="${htmlValue(lead.consent)}" placeholder="Consent or opt-out note"></td>
        <td><button class="icon-btn">Remove</button></td>`;
      $$('[data-lead-field]', tr).forEach(control => control.addEventListener('change', () => {
        state.leads[index][control.dataset.leadField] = control.value;
        saveState();
      }));
      $('.icon-btn', tr).addEventListener('click', () => {
        state.leads.splice(index, 1);
        saveState();
        renderLeads();
      });
      body.appendChild(tr);
    });
  }

  function totalEnquiries() {
    return (Number(state.metrics.portalEnquiries) || 0) + (Number(state.metrics.socialEnquiries) || 0);
  }

  function buildSellerReport() {
    const l = state.listing;
    const m = state.metrics;
    const completedTasks = state.tasks.filter(task => task.done).map(task => task.phase).join(', ') || 'No completed campaign activities recorded.';
    const report = `BLUE LILY PROPERTIES\nWEEKLY SELLER MARKETING REPORT\n\nProperty: ${display(l.address, 'Property to be inserted')} ${l.suburb ? `| ${l.suburb}` : ''}\nReporting period ending: ${display(m.weekEnding, 'Insert week ending date')}\nPractitioner: ${display(l.agentName, 'Insert practitioner name')}\n\n1. ACTIONS COMPLETED\n${display(m.actions, completedTasks)}\n\n2. BUYER RESPONSE\nTotal enquiries recorded: ${totalEnquiries()}\nPortal enquiries: ${display(m.portalEnquiries, '0')}\nSocial/direct enquiries: ${display(m.socialEnquiries, '0')}\nQualified enquiries: ${display(m.qualifiedEnquiries, '0')}\nViewings: ${display(m.viewings, '0')}\nOffers: ${display(m.offers, '0')}\n\n3. FEEDBACK THEMES\n${display(m.feedback, 'No buyer feedback recorded for this reporting period.')}\n\n4. MARKET OBSERVATIONS\n${display(m.market, 'No market observations recorded. Add supported pricing or competing-listing evidence where relevant.')}\n\n5. RECOMMENDED NEXT ACTIONS / APPROVAL REQUIRED\n${display(m.nextActions, 'Confirm the next campaign actions with the seller and office before changes are published.')}\n\nINTERNAL DRAFT FOOTER\nDRAFT FOR VERIFICATION. All property facts, monthly costs, location references, marketing claims and calls to action must be checked and approved before publication.`;
    state.reportOutput = report;
    $('#reportOutput').textContent = report;
    saveState('Seller report updated.');
    return report;
  }

  function renderReportArea() {
    renderLeads();
    $('#reportOutput').textContent = state.reportOutput || 'Complete weekly metrics and select “Build seller report”.';
  }

  function downloadText(filename, content, type = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function copyText(content, successMessage) {
    if (!content.trim()) return toast('Nothing to copy yet.');
    try {
      await navigator.clipboard.writeText(content);
      toast(successMessage);
    } catch (_error) {
      toast('Clipboard access was blocked. Select and copy the text manually.');
    }
  }

  function exportLeadsCsv() {
    const header = ['Date', 'Name', 'Source', 'Next Action', 'Consent / Opt-out Note'];
    const rows = state.leads.map(lead => [lead.date, lead.name, lead.source, lead.action, lead.consent]);
    const quote = value => `"${String(value || '').replace(/"/g, '""')}"`;
    const csv = [header, ...rows].map(row => row.map(quote).join(',')).join('\n');
    downloadText(`${slug(state.listing.listingRef || state.listing.suburb)}-lead-log.csv`, csv, 'text/csv;charset=utf-8');
    toast('Lead log exported.');
  }

  async function generateWithAi() {
    const prompt = buildPrompt();
    const button = $('#generateAiBtn');
    button.disabled = true;
    button.textContent = 'Generating…';
    $('#aiOutput').textContent = 'Preparing campaign draft…';
    try {
      const response = await fetch('/api/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'AI generation could not be completed.');
      state.aiOutput = data.output;
      $('#aiOutput').textContent = data.output;
      saveState('AI draft generated. Verify every claim before publication.');
    } catch (error) {
      $('#aiOutput').textContent = error.message || 'AI generation could not be completed.';
      toast('AI generation is not yet configured or failed.');
    } finally {
      button.disabled = false;
      button.textContent = 'Generate with AI';
    }
  }

  function bindControls() {
    $('#refreshVerificationBtn').addEventListener('click', () => { renderVerification(); toast('Verification dashboard refreshed.'); });
    $('#scanClaimsBtn').addEventListener('click', () => scanClaims(true));
    $('#addSourceBtn').addEventListener('click', () => { state.sources.push({ claim: '', source: '', accessed: today(), status: 'To verify' }); saveState(); renderSourceRows(); });
    $('#promptType').addEventListener('change', buildPrompt);
    $('#buildPromptBtn').addEventListener('click', () => { buildPrompt(); toast('Campaign prompt generated.'); });
    $('#copyPromptBtn').addEventListener('click', () => copyText($('#promptOutput').value, 'Prompt copied.'));
    $('#downloadPromptBtn').addEventListener('click', () => downloadText(`${slug(state.listing.listingRef || state.listing.suburb)}-${$('#promptType').value}-prompt.txt`, buildPrompt()));
    $('#generateAiBtn').addEventListener('click', generateWithAi);
    $('#copyAiOutputBtn').addEventListener('click', () => copyText(state.aiOutput || '', 'AI result copied.'));
    $('#resetTasksBtn').addEventListener('click', () => { state.tasks.forEach(task => { task.done = false; task.notes = ''; }); saveState('Launch task progress reset.'); renderLaunch(); });
    $('#addLeadBtn').addEventListener('click', () => { state.leads.push({ date: today(), name: '', source: 'Portal', action: '', consent: '' }); saveState(); renderLeads(); });
    $('#exportLeadsBtn').addEventListener('click', exportLeadsCsv);
    $('#buildReportBtn').addEventListener('click', buildSellerReport);
    $('#copyReportBtn').addEventListener('click', () => copyText(state.reportOutput || buildSellerReport(), 'Seller report copied.'));
    $('#printReportBtn').addEventListener('click', () => { if (!state.reportOutput) buildSellerReport(); window.print(); });
    $('#exportBackupBtn').addEventListener('click', () => { downloadText(`${slug(state.listing.listingRef || state.listing.suburb)}-project-backup.json`, JSON.stringify(state, null, 2), 'application/json;charset=utf-8'); toast('Project backup exported.'); });
    $('#importBackupInput').addEventListener('change', async event => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const imported = JSON.parse(await file.text());
        localStorage.setItem(STORAGE_KEY, JSON.stringify(imported));
        state = loadState();
        hydrate();
        toast('Project backup imported.');
      } catch (_error) { toast('The selected backup file is not valid JSON.'); }
      event.target.value = '';
    });
    $('#resetProjectBtn').addEventListener('click', () => { $('#confirmModal').hidden = false; });
    $('#cancelResetBtn').addEventListener('click', () => { $('#confirmModal').hidden = true; });
    $('#confirmResetBtn').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      state = initialState();
      $('#confirmModal').hidden = true;
      hydrate();
      navigate('dashboard');
      toast('Project data cleared.');
    });
  }

  function hydrate() {
    populateFormValuesOnly();
    refreshDashboard();
    renderVerification();
    renderLaunch();
    renderReportArea();
    buildPrompt();
    $('#aiOutput').textContent = state.aiOutput || 'No AI output generated yet.';
  }

  function populateFormValuesOnly() {
    $$('[data-field]').forEach(input => { input.value = state.listing[input.dataset.field] ?? ''; });
    $$('[data-array]').forEach(input => { input.checked = (state.listing[input.dataset.array] || []).includes(input.value); });
    $$('[data-metric]').forEach(input => { input.value = state.metrics[input.dataset.metric] ?? ''; });
    $('#claimText').value = state.claimText || '';
  }

  bindNavigation();
  populateForm();
  bindControls();
  hydrate();
})();
