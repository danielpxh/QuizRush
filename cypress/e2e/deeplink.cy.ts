/**
 * Regression check for the deep-link blank-page bug: visiting a tab route
 * directly (not via a tab tap) must render content on the first paint, with
 * no manual refresh.
 */
describe('Deep links render on first paint', () => {
  const visit = (path: string) =>
    cy.visit(path, {
      onBeforeLoad(win) {
        win.localStorage.clear();
        win.localStorage.setItem('qr-e2e', '1');
      },
    });

  it('/history shows content directly', () => {
    visit('/history');
    cy.contains('ion-title', 'History', { timeout: 8000 }).should('exist');
  });

  it('/settings shows content directly', () => {
    visit('/settings');
    cy.contains('Appearance', { timeout: 8000 }).should('exist');
  });

  it('/leaderboard shows content directly', () => {
    visit('/leaderboard');
    cy.contains('Leaderboard', { timeout: 8000 }).should('exist');
  });
});
