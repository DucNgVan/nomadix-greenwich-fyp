import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import AccordionTripWizardModal from '../../src/components/plan/AccordionTripWizardModal';

describe('TD-179 Mobile RED: Hotel Breakfast Gate Before Plan Generation', () => {
  test('RED-TD179-MOB-01: Blocks launch if Hotel breakfast question is unanswered, opens gate modal, then forwards hotelBreakfastIncluded', () => {
    const onComplete = jest.fn();
    const { getByTestId, queryByTestId } = render(
      <AccordionTripWizardModal
        visible={true}
        onClose={jest.fn()}
        onComplete={onComplete}
      />
    );

    // Step 1 -> 2 -> 3 -> 4 (Stay)
    fireEvent.press(getByTestId('trending-destination-danang'));
    fireEvent.press(getByTestId('when-next-btn'));
    fireEvent.press(getByTestId('preferences-next-btn'));
    fireEvent.press(getByTestId('spot-card-my-khe'));
    fireEvent.press(getByTestId('spots-continue-btn'));

    // Stay: pick Hotel WITHOUT tapping Yes/No breakfast option yet
    fireEvent.press(getByTestId('stay-option-hotel'));
    expect(getByTestId('stay-breakfast-yes')).toBeTruthy();
    expect(getByTestId('stay-breakfast-no')).toBeTruthy();
    expect(queryByTestId('stay-breakfast-gate-modal')).toBeNull();

    // Advance & attempt launch -> MUST block and show Breakfast Gate Modal
    fireEvent.press(getByTestId('stay-continue-btn'));
    fireEvent.press(getByTestId('invite-share-view-plan-btn'));

    expect(onComplete).not.toHaveBeenCalled();
    expect(getByTestId('stay-breakfast-gate-modal')).toBeTruthy();

    // Confirm No (find local breakfast outside) -> completes immediately with hotelBreakfastIncluded: false
    fireEvent.press(getByTestId('stay-gate-breakfast-no'));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ hotelBreakfastIncluded: false })
    );

    // Second render answering Yes inline on Stay step proceeds directly without gate blocking
    onComplete.mockClear();
    const view2 = render(
      <AccordionTripWizardModal
        visible={true}
        onClose={jest.fn()}
        onComplete={onComplete}
      />
    );
    fireEvent.press(view2.getByTestId('trending-destination-danang'));
    fireEvent.press(view2.getByTestId('when-next-btn'));
    fireEvent.press(view2.getByTestId('preferences-next-btn'));
    fireEvent.press(view2.getByTestId('spot-card-my-khe'));
    fireEvent.press(view2.getByTestId('spots-continue-btn'));
    fireEvent.press(view2.getByTestId('stay-option-hotel'));
    fireEvent.press(view2.getByTestId('stay-breakfast-yes'));
    fireEvent.press(view2.getByTestId('stay-continue-btn'));
    fireEvent.press(view2.getByTestId('invite-share-view-plan-btn'));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ hotelBreakfastIncluded: true })
    );
  });
});
