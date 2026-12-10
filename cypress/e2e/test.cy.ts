/**
 * End-to-end flows for the QuizRush client. These run fully local: the Open
 * Trivia DB call is stubbed so questions are deterministic and the suite needs
 * no network or backend.
 */

/** A stub Open Trivia DB response with predictable questions. */
function stubTrivia() {
  cy.intercept('GET', 'https://opentdb.com/api.php*', {
    statusCode: 200,
    body: {
      response_code: 0,
      results: Array.from({ length: 20 }, (_, i) => ({
        category: 'General Knowledge',
        type: 'multiple',
        difficulty: 'easy',
        question: `Cypress question ${i + 1}?`,
        correct_answer: `Correct ${i + 1}`,
        incorrect_answers: [`Wrong ${i}a`, `Wrong ${i}b`, `Wrong ${i}c`],
      })),
    },
  }).as('questions');
  // The session-token endpoints are best-effort; stub them so nothing hangs.
  cy.intercept('GET', 'https://opentdb.com/api_token.php*', {
    statusCode: 200,
    body: { response_code: 0, token: 'cypress-token' },
  });
}

describe('QuizRush', () => {
  beforeEach(() => {
    stubTrivia();
  });

  it('shows the home screen with the brand and start button', () => {
    cy.visit('/');
    cy.contains('ion-title', 'QuizRush').should('be.visible');
    cy.contains('ion-button', 'Start Quiz').should('be.visible');
  });

  it('navigates between the main tabs', () => {
    cy.visit('/');
    cy.get('ion-tab-button[tab="history"]').click();
    cy.contains('ion-title', 'History').should('exist');
    cy.get('ion-tab-button[tab="settings"]').click();
    cy.contains('ion-title', 'Settings').should('exist');
    cy.get('ion-tab-button[tab="home"]').click();
    cy.contains('ion-button', 'Start Quiz').should('be.visible');
  });

  it('plays a full quiz and reaches the results screen', () => {
    cy.visit('/');

    // Use the smallest quiz (5 questions) with no timer for a stable run.
    // Open the "Questions" selector and pick 5.
    cy.contains('ion-item', 'Questions').click();
    cy.get('ion-select-popover ion-radio, ion-alert button, ion-item')
      .contains('5')
      .click({ force: true });

    cy.contains('ion-button', 'Start Quiz').click();
    cy.wait('@questions');

    // Answer each question by clicking the first option; the app auto-advances
    // after a short reveal. Five questions, then results.
    for (let i = 0; i < 5; i++) {
      cy.get('.qr-answer', { timeout: 10000 }).first().click();
      // Wait out the reveal animation before the next question renders.
      cy.wait(1300);
    }

    cy.contains('Results', { timeout: 10000 }).should('exist');
    cy.contains('ion-button', 'Play again').should('be.visible');
    cy.contains('Review').should('exist');
  });

  it('records a finished game in history', () => {
    cy.visit('/');
    cy.contains('ion-button', 'Start Quiz').click();
    cy.wait('@questions');

    // Answer the default 10-question quiz.
    for (let i = 0; i < 10; i++) {
      cy.get('.qr-answer', { timeout: 10000 }).first().click();
      cy.wait(1300);
    }

    cy.contains('Results', { timeout: 10000 }).should('exist');
    cy.contains('ion-button', 'Home').click();

    cy.get('ion-tab-button[tab="history"]').click();
    cy.contains('Recent games').should('exist');
    cy.contains('General Knowledge').should('exist');
  });

  it('creates a custom pack from Home', () => {
    cy.visit('/');
    cy.contains('ion-item', 'My Packs').click();
    cy.contains('ion-title', 'My Packs').should('exist');
    cy.contains('ion-button', 'Create a pack').click();
    cy.contains('ion-title', 'Edit Pack').should('exist');
    cy.contains('ion-button', 'Add question').should('be.visible');
  });
});
