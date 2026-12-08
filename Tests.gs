function runSelfTests() {
  const tests = [
    function () {
      assertEqual_('alex@example.com', normalizedEmail_(' Alex@Example.com '), 'normalizes email');
    },
    function () {
      assertEqual_('alex@example.com', extractEmail_('Alex <alex@example.com>'), 'extracts email');
    },
    function () {
      assertTrue_(containsStopSignal_('Thanks, but the programme is full.'), 'detects stop signal');
    },
    function () {
      assertTrue_(!containsStopSignal_('Thanks, I will share this with the team.'), 'allows positive reply');
    },
    function () {
      assertEqual_('Hello\nWorld', stripHtml_('Hello<br>World'), 'converts HTML to text');
    },
    function () {
      assertEqual_('&lt;AI&gt;', escapeHtml_('<AI>'), 'escapes HTML');
    },
    function () {
      const values = {
        'Recipient Email': 'editor@publication.org',
        Opportunity: 'AI product podcast',
        Organization: 'Publication',
        'Source URL': 'https://publication.org/guests',
        'Topic Angle': 'How teams evaluate AI workflows',
        Subject: 'Guest idea',
        'Body HTML': 'Hello,<br>A specific pitch.',
        Status: OUTREACH_STATUS.READY,
        Approved: true,
        'Do Not Contact': false,
      };
      const row = {
        get: function (key) { return values[key]; },
        isApproved_: function () { return asBoolean_(values.Approved); },
        isDoNotContact_: function () { return asBoolean_(values['Do Not Contact']); },
      };
      values['Approval Fingerprint'] = approvalFingerprint_(row);
      assertTrue_(isApprovedForSend_(row), 'approved exact copy can send');
      values['Body HTML'] = 'Hello,<br>A changed pitch.';
      assertTrue_(!isApprovedForSend_(row), 'editing copy revokes approval');
      values['Body HTML'] = 'Hello,<br>A specific pitch.';
      values['Recipient Email'] = 'other@publication.org';
      assertTrue_(!isApprovedForSend_(row), 'changing recipient revokes approval');
    },
    function () {
      const row = { get: function (key) {
        const values = {
          'Recipient Email': 'public-contact@example.org',
          'Source URL': 'https://example.org/call-for-speakers',
          'Verified On': new Date(),
          Subject: 'Example',
          'Body HTML': 'Hello [your name]',
        };
        return values[key];
      } };
      assertTrue_(!validateNewOutreachRow_(row).ok, 'example row cannot send');
    },
  ];

  tests.forEach(function (test) { test(); });
  SpreadsheetApp.getUi().alert('All ' + tests.length + ' self-tests passed.');
}

function assertEqual_(expected, actual, label) {
  if (expected !== actual) {
    throw new Error(label + ': expected [' + expected + '] but got [' + actual + ']');
  }
}

function assertTrue_(condition, label) {
  if (!condition) throw new Error(label + ': expected true.');
}

