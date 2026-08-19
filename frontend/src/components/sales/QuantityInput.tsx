import { useState, useEffect, useImperativeHandle, forwardRef } from "react";
import { Input } from "../ui/Input";

interface QuantityInputProps {
  value: number;
  onChange: (quantity: number) => void;
}

export interface QuantityInputRef {
  getDisplayQuantity: () => string;
}

export const QuantityInput = forwardRef<QuantityInputRef, QuantityInputProps>(
  ({ value: initialValue, onChange }, ref) => {
    const [mode, setMode] = useState<"simple" | "pack">("simple");
    const [simpleQuantity, setSimpleQuantity] = useState(() => initialValue.toString());
    const [packCount, setPackCount] = useState("1");
    const [unitsPerPack, setUnitsPerPack] = useState(() => initialValue.toString());

    // Only sync on mode change, NOT on value change
    useEffect(() => {
      if (mode === "simple") {
        setSimpleQuantity(initialValue.toString());
      } else {
        setPackCount("1");
        setUnitsPerPack(initialValue.toString());
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode]);

    const handleSimpleChange = (newValue: string) => {
      setSimpleQuantity(newValue);
      const num = parseInt(newValue, 10);
      // Immediate calculation on change
      if (!isNaN(num) && num > 0) {
        onChange(num);
      } else {
        onChange(0);
      }
    };

    const handlePackCountChange = (newValue: string) => {
      setPackCount(newValue);
      // Only calculate if we have valid values
      const packs = parseInt(newValue, 10);
      const units = parseInt(unitsPerPack, 10);
      if (!isNaN(packs) && !isNaN(units) && packs > 0 && units > 0) {
        onChange(packs * units);
      } else if (newValue === "" || packs === 0) {
        // If empty or zero, pass 0 but don't reset other fields
        onChange(0);
      }
    };

    const handleUnitsPerPackChange = (newValue: string) => {
      setUnitsPerPack(newValue);
      // Only calculate if we have valid values
      const packs = parseInt(packCount, 10);
      const units = parseInt(newValue, 10);
      if (!isNaN(packs) && !isNaN(units) && packs > 0 && units > 0) {
        onChange(packs * units);
      } else if (newValue === "" || units === 0) {
        // If empty or zero, pass 0 but don't reset other fields
        onChange(0);
      }
    };

    const handleModeChange = (newMode: "simple" | "pack") => {
      setMode(newMode);
      if (newMode === "simple") {
        setSimpleQuantity(initialValue.toString());
      } else {
        setPackCount("1");
        setUnitsPerPack(initialValue.toString());
      }
    };

    const getPackTotal = () => {
      const packs = parseInt(packCount, 10);
      const units = parseInt(unitsPerPack, 10);
      if (!isNaN(packs) && !isNaN(units) && packs > 0 && units > 0) {
        return packs * units;
      }
      return 0;
    };

    useImperativeHandle(ref, () => ({
      getDisplayQuantity: () => {
        if (mode === "simple") {
          const num = parseInt(simpleQuantity, 10);
          return `${!isNaN(num) ? num : initialValue} pcs`;
        } else {
          const packs = parseInt(packCount, 10);
          const units = parseInt(unitsPerPack, 10);
          if (!isNaN(packs) && !isNaN(units) && packs > 0 && units > 0) {
            return `${packs} × ${units} pcs`;
          }
          return `${initialValue} pcs`;
        }
      },
    }));

    return (
      <div className="space-y-3">
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="quantityMode"
              checked={mode === "simple"}
              onChange={() => handleModeChange("simple")}
              className="w-4 h-4 text-blue-600"
            />
            <span className="text-sm font-medium text-slate-700">Simple</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="quantityMode"
              checked={mode === "pack"}
              onChange={() => handleModeChange("pack")}
              className="w-4 h-4 text-blue-600"
            />
            <span className="text-sm font-medium text-slate-700">Par lots</span>
          </label>
        </div>

        {mode === "simple" ? (
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min="1"
              value={simpleQuantity}
              onChange={(e) => handleSimpleChange(e.target.value)}
              className="w-24"
              placeholder="60"
            />
            <span className="text-sm text-slate-600">pcs</span>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="1"
                value={packCount}
                onChange={(e) => handlePackCountChange(e.target.value)}
                className="w-20"
                placeholder="1"
              />
              <span className="text-sm text-slate-600">×</span>
              <Input
                type="number"
                min="1"
                value={unitsPerPack}
                onChange={(e) => handleUnitsPerPackChange(e.target.value)}
                className="w-20"
                placeholder="10"
              />
              <span className="text-sm text-slate-600">pcs</span>
            </div>
            <div className="text-sm text-slate-500">
              Quantité totale : <span className="font-semibold">{getPackTotal()}</span> pcs
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setPackCount("1");
                  setUnitsPerPack("6");
                  onChange(6);
                }}
                className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-slate-600"
              >
                1×6
              </button>
              <button
                type="button"
                onClick={() => {
                  setPackCount("1");
                  setUnitsPerPack("10");
                  onChange(10);
                }}
                className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-slate-600"
              >
                1×10
              </button>
              <button
                type="button"
                onClick={() => {
                  setPackCount("1");
                  setUnitsPerPack("12");
                  onChange(12);
                }}
                className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-slate-600"
              >
                1×12
              </button>
              <button
                type="button"
                onClick={() => {
                  setPackCount("5");
                  setUnitsPerPack("12");
                  onChange(60);
                }}
                className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-slate-600"
              >
                5×12
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

QuantityInput.displayName = "QuantityInput";
