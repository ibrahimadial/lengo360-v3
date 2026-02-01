import { useCallback } from 'react';

export const useNumberInput = () => {
  const handleFocus = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '0' || value === '0.00' || value === '0,00') {
      e.target.value = '';
    }
    e.target.select();
  }, []);

  const handleBlur = useCallback((e: React.FocusEvent<HTMLInputElement>, onChange?: (value: string) => void) => {
    const value = e.target.value;
    if (value === '' || value === null || value === undefined) {
      e.target.value = '0';
      if (onChange) {
        onChange('0');
      }
    }
  }, []);

  return { handleFocus, handleBlur };
};
