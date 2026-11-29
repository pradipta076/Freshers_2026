import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCooldownRemainingMs,
  computeFeedbackAnalytics,
  FEEDBACK_LIMITS,
  formatRemainingCooldown,
  getRatingDescription,
  getRelevantCategories,
  validateAndBuildFeedbackPayload,
  type FeedbackRecord,
} from './feedbackLogic';

test('getRelevantCategories returns exact categories for each feedback type', () => {
  assert.deepEqual(
    getRelevantCategories('website').map((c) => c.key),
    ['websiteDesign']
  );
  assert.deepEqual(
    getRelevantCategories('event').map((c) => c.key),
    ['activities', 'eventOrganisation']
  );
  assert.deepEqual(
    getRelevantCategories('both').map((c) => c.key),
    ['websiteDesign', 'activities', 'eventOrganisation']
  );
});

test('getRatingDescription matches the exact 1-to-5 star labels', () => {
  assert.equal(getRatingDescription(1), 'Needs improvement');
  assert.equal(getRatingDescription(2), 'Fair');
  assert.equal(getRatingDescription(3), 'Good');
  assert.equal(getRatingDescription(4), 'Very good');
  assert.equal(getRatingDescription(5), 'Excellent');
  assert.equal(getRatingDescription(null), '');
});

test('validateAndBuildFeedbackPayload requires valid overallRating 1..5', () => {
  const missing = validateAndBuildFeedbackPayload({
    feedbackType: 'website',
    overallRating: null,
    categoryRatings: { websiteDesign: 5, activities: null, eventOrganisation: null },
    comment: 'Great website!',
    name: 'Aarav',
  });
  assert.equal(missing.valid, false);

  const outOfRange = validateAndBuildFeedbackPayload({
    feedbackType: 'website',
    overallRating: 6,
    categoryRatings: { websiteDesign: null, activities: null, eventOrganisation: null },
    comment: '',
    name: '',
  });
  assert.equal(outOfRange.valid, false);
});

test('validateAndBuildFeedbackPayload nulls out irrelevant categories and trims strings', () => {
  const websiteRes = validateAndBuildFeedbackPayload({
    feedbackType: 'website',
    overallRating: 5,
    categoryRatings: { websiteDesign: 5, activities: 4, eventOrganisation: 3 },
    comment: '  Smooth navigation and clear schedule.  ',
    name: '  Ananya  ',
  });
  assert.equal(websiteRes.valid, true);
  assert.deepEqual(websiteRes.payload, {
    feedbackType: 'website',
    overallRating: 5,
    categoryRatings: { websiteDesign: 5, activities: null, eventOrganisation: null },
    comment: 'Smooth navigation and clear schedule.',
    name: 'Ananya',
  });

  const eventRes = validateAndBuildFeedbackPayload({
    feedbackType: 'event',
    overallRating: 4,
    categoryRatings: { websiteDesign: 5, activities: 4, eventOrganisation: 5 },
    comment: '',
    name: '',
  });
  assert.equal(eventRes.valid, true);
  assert.deepEqual(eventRes.payload?.categoryRatings, {
    websiteDesign: null,
    activities: 4,
    eventOrganisation: 5,
  });
});

test('validateAndBuildFeedbackPayload enforces comment and name max lengths', () => {
  const tooLongComment = validateAndBuildFeedbackPayload({
    feedbackType: 'both',
    overallRating: 5,
    categoryRatings: { websiteDesign: null, activities: null, eventOrganisation: null },
    comment: 'a'.repeat(FEEDBACK_LIMITS.COMMENT_MAX_LENGTH + 1),
    name: '',
  });
  assert.equal(tooLongComment.valid, false);

  const tooLongName = validateAndBuildFeedbackPayload({
    feedbackType: 'both',
    overallRating: 5,
    categoryRatings: { websiteDesign: null, activities: null, eventOrganisation: null },
    comment: 'Nice!',
    name: 'n'.repeat(FEEDBACK_LIMITS.NAME_MAX_LENGTH + 1),
  });
  assert.equal(tooLongName.valid, false);
});

test('cooldown helpers enforce 5-minute window and format remaining time', () => {
  const start = 1_700_000_000_000;
  assert.equal(computeCooldownRemainingMs(start, start), FEEDBACK_LIMITS.COOLDOWN_MS);
  assert.equal(computeCooldownRemainingMs(start, start + 60_000), 240_000);
  assert.equal(computeCooldownRemainingMs(start, start + FEEDBACK_LIMITS.COOLDOWN_MS), 0);
  assert.equal(computeCooldownRemainingMs(start, start + FEEDBACK_LIMITS.COOLDOWN_MS + 5000), 0);
  assert.equal(computeCooldownRemainingMs(null, start), 0);

  assert.equal(formatRemainingCooldown(245_000), '4m 05s');
  assert.equal(formatRemainingCooldown(12_100), '13s');
});

test('computeFeedbackAnalytics calculates averages, star distribution, and category ratings', () => {
  const sample: FeedbackRecord[] = [
    {
      id: 'f1',
      feedbackType: 'website',
      overallRating: 5,
      categoryRatings: { websiteDesign: 5, activities: null, eventOrganisation: null },
      comment: 'Loved the invite card!',
      name: 'Riya',
      createdAt: new Date('2026-12-04T10:00:00Z'),
      createdAtIso: '2026-12-04T10:00:00.000Z',
    },
    {
      id: 'f2',
      feedbackType: 'both',
      overallRating: 4,
      categoryRatings: { websiteDesign: 3, activities: 5, eventOrganisation: 4 },
      comment: 'Great dance performances.',
      name: '',
      createdAt: new Date('2026-12-04T12:00:00Z'),
      createdAtIso: '2026-12-04T12:00:00.000Z',
    },
    {
      id: 'f3',
      feedbackType: 'event',
      overallRating: 5,
      categoryRatings: { websiteDesign: null, activities: 4, eventOrganisation: null },
      comment: '',
      name: 'Kiran',
      createdAt: new Date('2026-12-04T14:00:00Z'),
      createdAtIso: '2026-12-04T14:00:00.000Z',
    },
  ];

  const stats = computeFeedbackAnalytics(sample);
  assert.equal(stats.totalResponses, 3);
  assert.equal(stats.averageOverallRating, 4.67);
  assert.equal(stats.fiveStarCount, 2);
  assert.equal(stats.fiveStarSharePercent, 67);
  assert.equal(stats.writtenCommentsCount, 2);
  assert.deepEqual(stats.byType, { website: 1, event: 1, both: 1 });

  const websiteCat = stats.categoryAverages.find((c) => c.key === 'websiteDesign');
  const activitiesCat = stats.categoryAverages.find((c) => c.key === 'activities');
  const orgCat = stats.categoryAverages.find((c) => c.key === 'eventOrganisation');

  assert.equal(websiteCat?.average, 4);
  assert.equal(websiteCat?.count, 2);
  assert.equal(activitiesCat?.average, 4.5);
  assert.equal(activitiesCat?.count, 2);
  assert.equal(orgCat?.average, 4);
  assert.equal(orgCat?.count, 1);
});
