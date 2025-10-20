import React, { useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';

interface BudgetRangeSliderProps {
  value: [number, number];
  onChange: (value: [number, number]) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
}

const BudgetRangeSlider = ({ 
  value, 
  onChange, 
  min = 0, 
  max = 100000, 
  step = 1000,
  className = "" 
}: BudgetRangeSliderProps) => {
  const formatCurrency = (amount: number) => {
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(1)}L`;
    } else if (amount >= 1000) {
      return `₹${(amount / 1000).toFixed(0)}K`;
    } else {
      return `₹${amount}`;
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Budget Range</Label>
        <div className="text-sm font-medium text-primary">
          {formatCurrency(value[0])} - {formatCurrency(value[1])}
        </div>
      </div>
      
      <div className="px-2">
        <Slider
          value={value}
          onValueChange={onChange}
          min={min}
          max={max}
          step={step}
          className="w-full"
        />
      </div>
      
      <div className="flex justify-between text-xs text-muted-foreground px-2">
        <span>{formatCurrency(min)}</span>
        <span>{formatCurrency(max)}</span>
      </div>
    </div>
  );
};

export default BudgetRangeSlider;