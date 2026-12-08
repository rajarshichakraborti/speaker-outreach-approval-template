/**
 * AI & Product Outreach Automation
 *
 * Bind this script to a Google Sheet, run setupOutreachSheet(), review the
 * queued rows, and then installDailyTrigger(). See README.md for setup.
 */

const OUTREACH_CONFIG = Object.freeze({
  SHEET_NAME: 'Outreach Queue',
  LOG_SHEET_NAME: 'Outreach Log',
  TIMEZONE: 'Etc/UTC',
  SENDER_NAME: 'Your Name',
  SENDER_ROLE: 'Your role or professional title',
  DAILY_RUN_HOUR: 9,
  DAILY_RUN_MINUTE: 30,
  MAX_NEW_EMAILS_PER_DAY: 1,
  // Follow-ups need their own reviewed copy and approval. Keep them off here.
  MAX_FOLLOWUPS_PER_DAY: 0,
  MAX_FOLLOWUPS_PER_CONTACT: 2,
  FOLLOWUP_DELAYS_DAYS: [7, 7],
  MAX_SOURCE_AGE_DAYS: 45,
  MAX_APPROVAL_REQUESTS_PER_DAY: 1,
  DRY_RUN: true,
  LINKEDIN_URL: '',
});

const OUTREACH_HEADERS = Object.freeze([
  'ID',
  'Approved',
  'Do Not Contact',
  'Status',
  'Opportunity',
  'Organization',
  'Recipient Email',
  'Contact Name',
  'Source URL',
  'Verified On',
  'Location',
  'Format',
  'Topic Angle',
  'Subject',
  'Body HTML',
  'Initial Sent At',
  'Follow-up Due At',
  'Last Follow-up At',
  'Follow-up Count',
  'Gmail Thread ID',
  'Notes',
  'Approval Requested At',
  'Approval Fingerprint',
]);

const OUTREACH_STATUS = Object.freeze({
  DRAFT: 'DRAFT',
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  READY: 'READY',
  SENT: 'SENT',
  FOLLOWED_UP: 'FOLLOWED_UP',
  REPLIED: 'REPLIED',
  STOPPED: 'STOPPED',
  COMPLETED: 'COMPLETED',
  SKIPPED_DUPLICATE: 'SKIPPED_DUPLICATE',
  INVALID: 'INVALID',
});

const STOP_PATTERNS = Object.freeze([
  /unsubscribe/i,
  /remove me/i,
  /do not contact/i,
  /don['’]?t contact/i,
  /not interested/i,
  /no thanks/i,
  /please stop/i,
  /program(?:me)? (?:is )?(?:closed|full|set)/i,
  /agenda (?:is )?(?:closed|full|set)/i,
  /speaker (?:lineup|programme|program) (?:is )?(?:closed|full|set)/i,
]);

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Outreach Automation')
    .addItem('Set up sheets', 'setupOutreachSheet')
    .addItem('Preview next actions', 'previewNextActions')
    .addSeparator()
    .addItem('Run daily workflow now', 'runDailyOutreach')
    .addItem('Sync replies only', 'syncReplies')
    .addSeparator()
    .addItem('Install hourly cloud trigger', 'installHourlyTrigger')
    .addItem('Remove hourly cloud trigger', 'removeHourlyTrigger')
    .addItem('Run self-tests', 'runSelfTests')
    .addToUi();
}

function setupOutreachSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error('Open a Google Sheet and bind this Apps Script project to it.');
  }

  PropertiesService.getScriptProperties().setProperty(
    'OUTREACH_SPREADSHEET_ID',
    spreadsheet.getId()
  );

  const senderEmail = normalizedEmail_(
    Session.getEffectiveUser().getEmail() || Session.getActiveUser().getEmail()
  );
  if (senderEmail) {
    PropertiesService.getScriptProperties().setProperty(
      'OUTREACH_SENDER_EMAIL',
      senderEmail
    );
  }

  const queue = getOrCreateSheet_(spreadsheet, OUTREACH_CONFIG.SHEET_NAME);
  const log = getOrCreateSheet_(spreadsheet, OUTREACH_CONFIG.LOG_SHEET_NAME);

  ensureHeaders_(queue, OUTREACH_HEADERS);
  ensureHeaders_(log, ['Timestamp', 'ID', 'Action', 'Result', 'Details']);
  styleSheet_(queue, OUTREACH_HEADERS.length);
  styleSheet_(log, 5);

  if (queue.getLastRow() === 1) {
    queue.appendRow(exampleRow_());
  }

  queue.getRange(2, columnNumber_('Approved'), queue.getMaxRows() - 1, 1).insertCheckboxes();
  queue.getRange(2, columnNumber_('Do Not Contact'), queue.getMaxRows() - 1, 1).insertCheckboxes();

  queue.setFrozenRows(1);
  queue.autoResizeColumns(1, OUTREACH_HEADERS.length);
  queue.setColumnWidth(columnNumber_('Body HTML'), 420);
  queue.setColumnWidth(columnNumber_('Notes'), 320);

  log.setFrozenRows(1);
  log.autoResizeColumns(1, 5);

  logEvent_('SETUP', 'OK', 'Outreach sheets initialized.', 'SYSTEM');
  SpreadsheetApp.getUi().alert(
    'Setup complete. The example row is not approved and cannot send. Keep DRY_RUN=true until Preview looks correct.'
  );
}

function installDailyTrigger() {
  getSpreadsheet_();
  removeTriggersForFunction_('runDailyOutreach');
  ScriptApp.newTrigger('runDailyOutreach')
    .timeBased()
    .everyDays(1)
    .atHour(OUTREACH_CONFIG.DAILY_RUN_HOUR)
    .nearMinute(OUTREACH_CONFIG.DAILY_RUN_MINUTE)
    .inTimezone(OUTREACH_CONFIG.TIMEZONE)
    .create();

  logEvent_(
    'TRIGGER_INSTALLED',
    'OK',
    'Daily trigger installed near ' +
      pad2_(OUTREACH_CONFIG.DAILY_RUN_HOUR) + ':' +
      pad2_(OUTREACH_CONFIG.DAILY_RUN_MINUTE) + ' ' +
      OUTREACH_CONFIG.TIMEZONE,
    'SYSTEM'
  );
}

function removeDailyTrigger() {
  removeTriggersForFunction_('runDailyOutreach');
  logEvent_('TRIGGER_REMOVED', 'OK', 'Daily trigger removed.', 'SYSTEM');
}

function installHourlyTrigger() {
  getSpreadsheet_();
  removeTriggersForFunction_('runDailyOutreach');
  ScriptApp.newTrigger('runDailyOutreach').timeBased().everyHours(1).create();
  logEvent_('TRIGGER_INSTALLED', 'OK', 'Hourly cloud trigger installed.', 'SYSTEM');
}

function removeHourlyTrigger() {
  removeTriggersForFunction_('runDailyOutreach');
  logEvent_('TRIGGER_REMOVED', 'OK', 'Hourly cloud trigger removed.', 'SYSTEM');
}

function runDailyOutreach() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    logEvent_('RUN_SKIPPED', 'LOCKED', 'Another run is already active.', 'SYSTEM');
    return;
  }

  try {
    const replySummary = syncReplies_();
    const approvalSummary = processApprovalQueue_();
    const newSummary = sendNewOutreach_();
    const followupSummary = sendDueFollowups_();
    logEvent_(
      'DAILY_RUN',
      'OK',
      JSON.stringify({ replies: replySummary, approvals: approvalSummary, newEmails: newSummary, followups: followupSummary }),
      'SYSTEM'
    );
  } catch (error) {
    logEvent_('DAILY_RUN', 'ERROR', error.stack || String(error), 'SYSTEM');
    throw error;
  } finally {
    lock.releaseLock();
  }
}

function processApprovalQueue_() {
  const rows = readRows_(getQueueSheet_());
  const summary = { requested: 0, approved: 0, invalid: 0 };
  const today = dayKey_(new Date());
  let requestedToday = rows.filter(function (row) {
    const requestedAt = asDate_(row.get('Approval Requested At'));
    return requestedAt && dayKey_(requestedAt) === today;
  }).length;

  rows.forEach(function (row) {
    const status = normalizedStatus_(row.get('Status'));
    if (![OUTREACH_STATUS.DRAFT, OUTREACH_STATUS.PENDING_APPROVAL, OUTREACH_STATUS.READY].includes(status)) return;
    if (row.isDoNotContact_()) return;

    const validation = validateNewOutreachRow_(row);
    if (!validation.ok) {
      if (status !== OUTREACH_STATUS.DRAFT) {
        row.set('Status', OUTREACH_STATUS.INVALID);
        row.appendNote_(validation.reason);
        summary.invalid += 1;
      }
      return;
    }

    const fingerprint = approvalFingerprint_(row);
    const stored = String(row.get('Approval Fingerprint') || '');
    if (stored && stored === fingerprint && row.isApproved_()) {
      if (status !== OUTREACH_STATUS.READY) row.set('Status', OUTREACH_STATUS.READY);
      summary.approved += 1;
      return;
    }

    // Any edit to recipient or copy invalidates the previous approval.
    if (row.isApproved_()) row.set('Approved', false);
    if (status !== OUTREACH_STATUS.PENDING_APPROVAL) row.set('Status', OUTREACH_STATUS.PENDING_APPROVAL);
    if (stored === fingerprint || requestedToday >= OUTREACH_CONFIG.MAX_APPROVAL_REQUESTS_PER_DAY) return;

    const recipient = normalizedEmail_(row.get('Recipient Email'));
    if (hasPriorSentMail_(recipient)) {
      row.set('Status', OUTREACH_STATUS.SKIPPED_DUPLICATE);
      row.appendNote_('Skipped: Gmail Sent already contains mail to this recipient.');
      logEvent_('APPROVAL', 'DUPLICATE', recipient, row.id());
      return;
    }

    try {
      sendApprovalRequest_(row);
      row.set('Approval Fingerprint', fingerprint);
      row.set('Approval Requested At', new Date());
      logEvent_('APPROVAL', 'REQUESTED', recipient + ' | ' + row.get('Subject'), row.id());
      requestedToday += 1;
      summary.requested += 1;
    } catch (error) {
      row.appendNote_('Approval request failed: ' + String(error));
      logEvent_('APPROVAL', 'ERROR', String(error), row.id());
    }
  });
  return summary;
}

function sendApprovalRequest_(row) {
  const spreadsheet = getSpreadsheet_();
  const link = spreadsheet.getUrl() + '#gid=' + getQueueSheet_().getSheetId() + '&range=B' + row.rowNumber_;
  const subject = '[Review outreach] ' + String(row.get('Organization') || row.get('Opportunity')).trim();
  const preview = [
    'Review this exact outreach before it can be sent.',
    'Recipient: ' + row.get('Recipient Email'),
    'Opportunity: ' + row.get('Opportunity'),
    'Source: ' + row.get('Source URL'),
    'Subject: ' + row.get('Subject'),
    '',
    stripHtml_(row.get('Body HTML')),
    '',
    'To approve on your phone, open the queue row, check Approved, and leave Do Not Contact unchecked:',
    link,
    'The next scheduled run sends at most one approved new email. Editing the copy or recipient resets approval.',
  ].join('\n');
  GmailApp.sendEmail(senderEmail_(), subject, preview, { name: OUTREACH_CONFIG.SENDER_NAME });
}

function approvalFingerprint_(row) {
  const exact = [
    normalizedEmail_(row.get('Recipient Email')),
    String(row.get('Opportunity') || '').trim(),
    String(row.get('Organization') || '').trim(),
    String(row.get('Source URL') || '').trim(),
    String(row.get('Topic Angle') || '').trim(),
    String(row.get('Subject') || '').trim(),
    String(row.get('Body HTML') || '').trim(),
  ].join('\n---\n');
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, exact);
  return bytes.map(function (byte) { return ('0' + (byte & 0xff).toString(16)).slice(-2); }).join('');
}

function syncReplies() {
  const summary = syncReplies_();
  SpreadsheetApp.getUi().alert(
    'Reply sync complete: ' + summary.replied + ' replied, ' + summary.stopped + ' stopped.'
  );
}

function syncReplies_() {
  const sheet = getQueueSheet_();
  const rows = readRows_(sheet);
  const selfEmail = senderEmail_();
  const summary = { checked: 0, replied: 0, stopped: 0, missingThread: 0 };

  rows.forEach(function (row) {
    const status = normalizedStatus_(row.get('Status'));
    if (![OUTREACH_STATUS.SENT, OUTREACH_STATUS.FOLLOWED_UP].includes(status)) return;

    const thread = findThreadForRow_(row);
    if (!thread) {
      summary.missingThread += 1;
      return;
    }

    summary.checked += 1;
    const initialSentAt = asDate_(row.get('Initial Sent At'));
    const externalMessages = thread.getMessages().filter(function (message) {
      const sender = normalizedEmail_(extractEmail_(message.getFrom()));
      return sender && sender !== selfEmail && (!initialSentAt || message.getDate() > initialSentAt);
    });

    if (!externalMessages.length) return;

    const latestReply = externalMessages[externalMessages.length - 1];
    const replyText = latestReply.getPlainBody() || '';
    const stopped = containsStopSignal_(replyText);
    row.set('Status', stopped ? OUTREACH_STATUS.STOPPED : OUTREACH_STATUS.REPLIED);
    row.set('Follow-up Due At', '');
    row.appendNote_(
      (stopped ? 'Stop/decline signal' : 'Reply') +
        ' received from ' + latestReply.getFrom() +
        ' on ' + formatDate_(latestReply.getDate()) + '.'
    );
    logEvent_(
      'REPLY_DETECTED',
      stopped ? 'STOPPED' : 'REPLIED',
      truncate_(replyText.replace(/\s+/g, ' ').trim(), 240),
      row.id()
    );
    if (stopped) summary.stopped += 1;
    else summary.replied += 1;
  });

  return summary;
}

function sendNewOutreach_() {
  const sheet = getQueueSheet_();
  const rows = readRows_(sheet);
  const alreadySentToday = countRowsSentToday_(rows, 'Initial Sent At');
  const remaining = Math.max(0, OUTREACH_CONFIG.MAX_NEW_EMAILS_PER_DAY - alreadySentToday);
  const summary = { sent: 0, dryRun: 0, invalid: 0, duplicates: 0, remaining: remaining };

  if (!remaining) return summary;

  const candidates = rows.filter(function (row) {
    return isApprovedForSend_(row);
  });

  for (let i = 0; i < candidates.length && summary.sent + summary.dryRun < remaining; i += 1) {
    const row = candidates[i];
    const validation = validateNewOutreachRow_(row);
    if (!validation.ok) {
      row.set('Status', OUTREACH_STATUS.INVALID);
      row.appendNote_(validation.reason);
      logEvent_('NEW_EMAIL', 'INVALID', validation.reason, row.id());
      summary.invalid += 1;
      continue;
    }

    const recipient = normalizedEmail_(row.get('Recipient Email'));
    if (hasPriorSentMail_(recipient)) {
      row.set('Status', OUTREACH_STATUS.SKIPPED_DUPLICATE);
      row.appendNote_('Skipped: Gmail Sent already contains mail to this recipient.');
      logEvent_('NEW_EMAIL', 'DUPLICATE', recipient, row.id());
      summary.duplicates += 1;
      continue;
    }

    if (OUTREACH_CONFIG.DRY_RUN) {
      row.appendNote_('DRY RUN: would send to ' + recipient + '.');
      logEvent_('NEW_EMAIL', 'DRY_RUN', recipient + ' | ' + row.get('Subject'), row.id());
      summary.dryRun += 1;
      continue;
    }

    try {
      GmailApp.sendEmail(
        recipient,
        String(row.get('Subject')).trim(),
        stripHtml_(row.get('Body HTML')),
        {
          htmlBody: String(row.get('Body HTML')).trim(),
          name: OUTREACH_CONFIG.SENDER_NAME,
        }
      );

      Utilities.sleep(1000);
      const sentAt = new Date();
      const thread = findThreadByRecipientAndSubject_(recipient, row.get('Subject'));
      row.set('Status', OUTREACH_STATUS.SENT);
      row.set('Initial Sent At', sentAt);
      row.set('Follow-up Count', 0);
      row.set('Follow-up Due At', addDays_(sentAt, OUTREACH_CONFIG.FOLLOWUP_DELAYS_DAYS[0]));
      if (thread) row.set('Gmail Thread ID', thread.getId());
      row.appendNote_('Initial outreach sent on ' + formatDate_(sentAt) + '.');
      logEvent_('NEW_EMAIL', 'SENT', recipient + ' | ' + row.get('Subject'), row.id());
      summary.sent += 1;
    } catch (error) {
      row.appendNote_('Send failed: ' + String(error));
      logEvent_('NEW_EMAIL', 'ERROR', error.stack || String(error), row.id());
    }
  }

  return summary;
}

function sendDueFollowups_() {
  // This shareable version never sends follow-ups without a separate approval flow.
  return { disabled: true };
}

function previewNextActions() {
  const sheet = getQueueSheet_();
  const rows = readRows_(sheet);
  const now = new Date();

  const newRows = rows.filter(function (row) {
    return isApprovedForSend_(row);
  });

  const followupRows = rows.filter(function (row) {
    const due = asDate_(row.get('Follow-up Due At'));
    const status = normalizedStatus_(row.get('Status'));
    return row.isApproved_() &&
      !row.isDoNotContact_() &&
      [OUTREACH_STATUS.SENT, OUTREACH_STATUS.FOLLOWED_UP].includes(status) &&
      due && due <= now;
  });

  const preview = [
    'Mode: ' + (OUTREACH_CONFIG.DRY_RUN ? 'DRY RUN (nothing sends)' : 'LIVE'),
    'New emails ready: ' + newRows.length,
    'Follow-ups due (not auto-sent): ' + followupRows.length,
    '',
    'Next new: ' + (newRows[0] ? newRows[0].get('Recipient Email') + ' — ' + newRows[0].get('Subject') : 'none'),
    'Next follow-up: ' + (followupRows[0] ? followupRows[0].get('Recipient Email') + ' — ' + followupRows[0].get('Opportunity') : 'none'),
  ].join('\n');

  SpreadsheetApp.getUi().alert(preview);
}

function isApprovedForSend_(row) {
  return row.isApproved_() &&
    !row.isDoNotContact_() &&
    normalizedStatus_(row.get('Status')) === OUTREACH_STATUS.READY &&
    String(row.get('Approval Fingerprint') || '') === approvalFingerprint_(row);
}

function validateNewOutreachRow_(row) {
  const email = normalizedEmail_(row.get('Recipient Email'));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, reason: 'Recipient email is missing or invalid.' };
  }
  if (/(^|@)example\.(com|org|net)$/.test(email)) {
    return { ok: false, reason: 'Replace the example recipient with a verified public address.' };
  }

  const sourceUrl = String(row.get('Source URL') || '').trim();
  if (!/^https?:\/\//i.test(sourceUrl)) {
    return { ok: false, reason: 'A public source URL is required; never send to a guessed or scraped address.' };
  }

  const verifiedOn = asDate_(row.get('Verified On'));
  if (!verifiedOn) {
    return { ok: false, reason: 'Verified On is required.' };
  }

  const sourceAge = Math.floor((Date.now() - verifiedOn.getTime()) / 86400000);
  if (sourceAge > OUTREACH_CONFIG.MAX_SOURCE_AGE_DAYS) {
    return { ok: false, reason: 'Source verification is ' + sourceAge + ' days old; re-verify the opportunity.' };
  }

  if (!String(row.get('Subject') || '').trim()) {
    return { ok: false, reason: 'Subject is required.' };
  }

  if (!String(row.get('Body HTML') || '').trim()) {
    return { ok: false, reason: 'Body HTML is required.' };
  }
  if (/\[(?:your name|your role|one truthful proof point)\]/i.test(String(row.get('Body HTML')))) {
    return { ok: false, reason: 'Replace the example placeholders in the email body.' };
  }

  return { ok: true };
}

function buildFollowupHtml_(row, followupCount) {
  const name = String(row.get('Contact Name') || '').trim();
  const greeting = name ? 'Hello ' + escapeHtml_(name) + ',' : 'Hello,';
  const opportunity = escapeHtml_(row.get('Opportunity') || row.get('Organization') || 'the opportunity');
  const angle = escapeHtml_(row.get('Topic Angle') || 'the proposed practical AI and product session');
  const signature =
    '<br><br>Best,<br>' + escapeHtml_(OUTREACH_CONFIG.SENDER_NAME) +
    '<br>' + escapeHtml_(OUTREACH_CONFIG.SENDER_ROLE) +
    (OUTREACH_CONFIG.LINKEDIN_URL
      ? '<br><a href="' + escapeHtml_(OUTREACH_CONFIG.LINKEDIN_URL) + '">LinkedIn profile</a>'
      : '');

  if (followupCount === 0) {
    return greeting +
      '<br><br>Following up on my proposal for ' + opportunity + '. ' +
      'A concise way to frame the contribution is <strong>' + angle + '</strong>.' +
      '<br><br>If it could fit a talk, panel, article, podcast, or workshop, I’d be happy to send a fuller abstract. ' +
      'No problem if the programme or editorial calendar is already set.' + signature;
  }

  return greeting +
    '<br><br>One final note to close the loop on ' + opportunity + '. ' +
    'I remain happy to contribute on <strong>' + angle + '</strong>, including at a future event or edition.' +
    '<br><br>If the programme is closed, no response is needed and I will not follow up again.' + signature;
}

function externalReplyState_(thread, row) {
  const selfEmail = senderEmail_();
  const initialSentAt = asDate_(row.get('Initial Sent At'));
  const replies = thread.getMessages().filter(function (message) {
    const sender = normalizedEmail_(extractEmail_(message.getFrom()));
    return sender && sender !== selfEmail && (!initialSentAt || message.getDate() > initialSentAt);
  });
  const combined = replies.map(function (message) { return message.getPlainBody() || ''; }).join('\n');
  return { hasReply: replies.length > 0, stopped: containsStopSignal_(combined) };
}

function findThreadForRow_(row) {
  const threadId = String(row.get('Gmail Thread ID') || '').trim();
  if (threadId) {
    try {
      const thread = GmailApp.getThreadById(threadId);
      if (thread) return thread;
    } catch (error) {
      // Fall through to a Gmail search.
    }
  }

  const recipient = normalizedEmail_(row.get('Recipient Email'));
  const subject = String(row.get('Subject') || '').trim();
  const thread = findThreadByRecipientAndSubject_(recipient, subject);
  if (thread) row.set('Gmail Thread ID', thread.getId());
  return thread;
}

function findThreadByRecipientAndSubject_(recipient, subject) {
  const query =
    'in:sent to:' + recipient +
    ' subject:"' + escapeGmailQuery_(subject) + '"';
  const threads = GmailApp.search(query, 0, 10);
  if (!threads.length) return null;
  threads.sort(function (a, b) { return b.getLastMessageDate() - a.getLastMessageDate(); });
  return threads[0];
}

function hasPriorSentMail_(recipient) {
  return GmailApp.search('in:sent to:' + recipient, 0, 1).length > 0;
}

function readRows_(sheet) {
  if (sheet.getLastRow() < 2) return [];
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, OUTREACH_HEADERS.length).getValues();
  return values.map(function (rowValues, index) {
    return new OutreachRow_(sheet, index + 2, rowValues);
  });
}

function OutreachRow_(sheet, rowNumber, values) {
  this.sheet_ = sheet;
  this.rowNumber_ = rowNumber;
  this.values_ = values;
}

OutreachRow_.prototype.get = function (header) {
  return this.values_[columnNumber_(header) - 1];
};

OutreachRow_.prototype.set = function (header, value) {
  const column = columnNumber_(header);
  this.values_[column - 1] = value;
  this.sheet_.getRange(this.rowNumber_, column).setValue(value);
};

OutreachRow_.prototype.id = function () {
  return String(this.get('ID') || 'ROW-' + this.rowNumber_);
};

OutreachRow_.prototype.isApproved_ = function () {
  return asBoolean_(this.get('Approved'));
};

OutreachRow_.prototype.isDoNotContact_ = function () {
  return asBoolean_(this.get('Do Not Contact'));
};

OutreachRow_.prototype.appendNote_ = function (note) {
  const existing = String(this.get('Notes') || '').trim();
  const next = (existing ? existing + '\n' : '') + '[' + formatDate_(new Date()) + '] ' + note;
  this.set('Notes', next);
};

function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('OUTREACH_SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error('Run setupOutreachSheet() from the bound Google Sheet first.');
  PropertiesService.getScriptProperties().setProperty('OUTREACH_SPREADSHEET_ID', active.getId());
  return active;
}

function senderEmail_() {
  const properties = PropertiesService.getScriptProperties();
  const stored = normalizedEmail_(properties.getProperty('OUTREACH_SENDER_EMAIL'));
  if (stored) return stored;

  const sessionEmail = normalizedEmail_(
    Session.getEffectiveUser().getEmail() || Session.getActiveUser().getEmail()
  );
  if (!sessionEmail) {
    throw new Error(
      'Could not determine the authorized Gmail address. Run setupOutreachSheet() manually once.'
    );
  }

  properties.setProperty('OUTREACH_SENDER_EMAIL', sessionEmail);
  return sessionEmail;
}

function getQueueSheet_() {
  const sheet = getSpreadsheet_().getSheetByName(OUTREACH_CONFIG.SHEET_NAME);
  if (!sheet) throw new Error('Missing sheet: ' + OUTREACH_CONFIG.SHEET_NAME + '. Run setupOutreachSheet().');
  return sheet;
}

function getOrCreateSheet_(spreadsheet, name) {
  return spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
}

function ensureHeaders_(sheet, headers) {
  const existing = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  const hasContent = existing.some(function (value) { return String(value).trim(); });
  if (hasContent && existing.join('|') !== headers.join('|')) {
    throw new Error('Unexpected headers in ' + sheet.getName() + '. Use a new sheet or restore the documented header order.');
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
}

function styleSheet_(sheet, columnCount) {
  sheet.getRange(1, 1, 1, columnCount)
    .setFontWeight('bold')
    .setBackground('#1f4e78')
    .setFontColor('#ffffff');
}

function exampleRow_() {
  const body =
    'Hello Example Team,<br><br>' +
    'I saw your public call for speakers and would like to propose a practical, vendor-neutral session:<br><br>' +
    '<strong>AI Evals as Product Work</strong><br><br>' +
    'I’m [your name], and my relevant experience is [one truthful proof point].<br><br>' +
    'Would this be useful for your audience?<br><br>' +
    'Best,<br>[your name]<br>[your role]';

  const values = {
    ID: 'EXAMPLE-001',
    Approved: false,
    'Do Not Contact': false,
    Status: OUTREACH_STATUS.DRAFT,
    Opportunity: 'Example AI Product Event',
    Organization: 'Example Organization',
    'Recipient Email': 'public-contact@example.org',
    'Contact Name': 'Example Team',
    'Source URL': 'https://example.org/call-for-speakers',
    'Verified On': new Date(),
    Location: 'Online',
    Format: 'Talk',
    'Topic Angle': 'AI evals as a product-management discipline',
    Subject: 'Speaker proposal — AI evals as product work',
    'Body HTML': body,
    'Follow-up Count': 0,
    Notes: 'Example only. Replace it; the next run will email you an approval preview.',
  };

  return OUTREACH_HEADERS.map(function (header) {
    return Object.prototype.hasOwnProperty.call(values, header) ? values[header] : '';
  });
}

function logEvent_(action, result, details, id) {
  const spreadsheet = getSpreadsheet_();
  const sheet = getOrCreateSheet_(spreadsheet, OUTREACH_CONFIG.LOG_SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    ensureHeaders_(sheet, ['Timestamp', 'ID', 'Action', 'Result', 'Details']);
  }
  sheet.appendRow([new Date(), id || '', action, result, details || '']);
}

function countRowsSentToday_(rows, header) {
  const today = dayKey_(new Date());
  return rows.filter(function (row) {
    const date = asDate_(row.get(header));
    return date && dayKey_(date) === today;
  }).length;
}

function columnNumber_(header) {
  const index = OUTREACH_HEADERS.indexOf(header);
  if (index === -1) throw new Error('Unknown outreach column: ' + header);
  return index + 1;
}

function removeTriggersForFunction_(functionName) {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === functionName) ScriptApp.deleteTrigger(trigger);
  });
}

function containsStopSignal_(text) {
  return STOP_PATTERNS.some(function (pattern) { return pattern.test(String(text || '')); });
}

function normalizedStatus_(value) {
  return String(value || '').trim().toUpperCase();
}

function normalizedEmail_(value) {
  return String(value || '').trim().toLowerCase();
}

function extractEmail_(fromHeader) {
  const text = String(fromHeader || '').trim();
  const angleMatch = text.match(/<([^>]+)>/);
  return angleMatch ? angleMatch[1] : text;
}

function asBoolean_(value) {
  if (value === true) return true;
  return ['true', 'yes', '1', 'approved'].includes(String(value || '').trim().toLowerCase());
}

function asDate_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) return value;
  if (!value) return null;
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? null : parsed;
}

function addDays_(date, days) {
  const result = new Date(date.getTime());
  result.setDate(result.getDate() + Number(days || 0));
  return result;
}

function dayKey_(date) {
  return Utilities.formatDate(date, OUTREACH_CONFIG.TIMEZONE, 'yyyy-MM-dd');
}

function formatDate_(date) {
  return Utilities.formatDate(date, OUTREACH_CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm');
}

function pad2_(value) {
  return String(value).padStart(2, '0');
}

function stripHtml_(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<li>/gi, '- ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function escapeHtml_(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeGmailQuery_(value) {
  return String(value || '').replace(/["\\]/g, ' ');
}

function truncate_(value, maxLength) {
  const text = String(value || '');
  return text.length <= maxLength ? text : text.slice(0, maxLength - 1) + '…';
}
