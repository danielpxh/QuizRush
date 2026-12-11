/**
 * End-to-end flows for the QuizRush client. These run fully local: the Open
 * Trivia DB call is stubbed so questions are deterministic and the suite needs
 * no network or backend.
 */

/** Stub Open Trivia DB (questions + session token) for deterministic runs. */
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
  cy.intercept('GET', 'https://opentdb.com/api_token.php*', {
    statusCode: 200,
    body: { response_code: 0, token: 'cypress-token' },
  });
}

/**
 * Play through `count` questions by tapping the first answer each time.
 * Each question re-renders the answer list, so we wait for the progress
 * counter to show the expected question before interacting, then wait out
 * the answer-reveal animation — this avoids element-detached races.
 */
function playQuestions(count: number) {
  for (let i = 0; i < count; i++) {
    // The toolbar shows "<n> / <total>"; wait for this question to be current.
    cy.contains('ion-title', `${i + 1} / `, { timeout: 10000 })
      .first()
      .should('exist');
    cy.get('.qr-answer').first().should('be.visible').click();
    // Wait out the ~1.1s answer reveal before the next question renders.
    cy.wait(1300);
  }
}

describe('QuizRush', () => {
  beforeEach(() => {
    stubTrivia();
    // Start every test from a clean local state, and flag the app to disable
    // Ionic animations so page transitions settle instantly.
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.clear();
        win.localStorage.setItem('qr-e2e', '1');
      },
    });
  });

  it('shows the home screen with the brand and start button', () => {
    cy.contains('QuizRush').should('exist');
    cy.contains('Ready to rush?').should('be.visible');
    // The start button sits below the fold; assert existence, not visibility.
    cy.contains('ion-button', 'Start Quiz').should('exist');
  });

  it('navigates between the main tabs', () => {
    cy.get('ion-tab-button[tab="history"]').click();
    cy.contains('No games yet').should('exist');

    cy.get('ion-tab-button[tab="settings"]').click();
    cy.contains('Appearance').should('exist');

    cy.get('ion-tab-button[tab="leaderboard"]').click();
    cy.contains('Leaderboard').should('exist');

    cy.get('ion-tab-button[tab="home"]').click();
    cy.contains('Ready to rush?').should('be.visible');
  });

  it('plays a full quiz and reaches the results screen', () => {
    // Default config is 10 questions with a timer; just start it.
    cy.contains('ion-button', 'Start Quiz')
      .first()
      .scrollIntoView()
      .click({ force: true });
    cy.wait('@questions');

    playQuestions(10);

    cy.contains('ion-title', 'Results', { timeout: 15000 }).should('exist');
    cy.contains('ion-button', 'Play again').should('exist');
    cy.contains('Review').should('exist');
  });

  it('records a finished game in history', () => {
    cy.contains('ion-button', 'Start Quiz')
      .first()
      .scrollIntoView()
      .click({ force: true });
    cy.wait('@questions');

    playQuestions(10);
    cy.contains('ion-title', 'Results', { timeout: 15000 }).should('exist');

    // Back to the tabbed shell, then into History.
    cy.contains('ion-button', 'Home').first().click({ force: true });
    cy.get('ion-tab-button[tab="history"]').click();

    cy.contains('Recent games', { timeout: 10000 }).should('exist');
    cy.contains('General Knowledge').should('exist');
  });

  it('creates a custom pack from Home', () => {
    cy.contains('ion-item', 'My Packs').first().click({ force: true });
    cy.contains('ion-title', 'My Packs').should('exist');
    cy.contains('ion-button', 'Create a pack').first().click({ force: true });
    cy.contains('ion-title', 'Edit Pack').should('exist');
    cy.contains('ion-button', 'Add question').should('exist');
  });
});
