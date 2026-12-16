import { AttachInternals, Component, Event, h, Prop, State, Watch } from '@stencil/core';
import type { EventEmitter } from '@stencil/core';

export type DgarzInputType = 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number';

// Validity flags copied from the inner input to the form-associated host.
const VALIDITY_FLAGS = ['valueMissing', 'typeMismatch', 'patternMismatch', 'tooLong', 'tooShort',
  'rangeUnderflow', 'rangeOverflow', 'stepMismatch', 'badInput', 'customError'] as const;

/** Native text field. Prefer `label` for the accessible name. Form-associated:
 *  inside a `<form>` it submits `name`/`value`, takes part in validation
 *  (`required`, `type`), and follows form reset and disabled fieldsets. */
@Component({ tag: 'dgarz-input', styleUrl: 'input.css', shadow: true, formAssociated: true })
export class DgarzInput {
  @AttachInternals() internals!: ElementInternals;
  private inputEl?: HTMLInputElement;
  private initialValue = '';
  /** Disabled by an ancestor `<fieldset disabled>`. */
  @State() fieldsetDisabled = false;

  /** Native input type subset for text-like fields. */
  @Prop() type: DgarzInputType = 'text';
  /** Current value; mutable for two-way updates from the control. */
  @Prop({ mutable: true, reflect: true }) value = '';
  /** Name under which the value is submitted with its form. */
  @Prop({ reflect: true }) name?: string;
  /** Visible and accessible label. Prefer this over a placeholder-only name. */
  @Prop() label = '';
  /** Placeholder shown when the value is empty. */
  @Prop() placeholder = '';
  /** Prevents editing. */
  @Prop({ reflect: true }) disabled = false;
  /** Allows focus without editing. */
  @Prop({ reflect: true }) readonly = false;
  /** Marks the field as required. */
  @Prop({ reflect: true }) required = false;
  /** Visual and ARIA invalid state. */
  @Prop({ reflect: true }) invalid = false;
  /** Native autocomplete hint. */
  @Prop() autocomplete?: string;

  /** Emitted on every input with the current value. */
  @Event({ eventName: 'dgarz-input', bubbles: true, composed: true, cancelable: false })
  dgarzInput!: EventEmitter<string>;

  /** Emitted when the control commits a change. */
  @Event({ eventName: 'dgarz-change', bubbles: true, composed: true, cancelable: false })
  dgarzChange!: EventEmitter<string>;

  componentWillLoad() {
    this.initialValue = this.value;
  }

  componentDidRender() {
    this.syncForm();
  }

  /** Any new value (typed, set from code, form reset) reaches the form at
   *  once; validity follows on the next render, when the inner input has it. */
  @Watch('value')
  @Watch('disabled')
  syncFormValue() {
    const internals = this.internals;
    if (internals && typeof internals.setFormValue === 'function') {
      internals.setFormValue(this.disabled ? null : this.value);
    }
  }

  /** Called by the form on reset: back to the first value. */
  formResetCallback() {
    this.value = this.initialValue;
  }

  formDisabledCallback(disabled: boolean) {
    this.fieldsetDisabled = disabled;
  }

  // Value and validity go to the form through ElementInternals. Environments
  // without it (SSR, older browsers, jsdom) simply skip this.
  private syncForm() {
    const internals = this.internals;
    if (!internals || typeof internals.setFormValue !== 'function') return;
    this.syncFormValue();
    const input = this.inputEl;
    if (typeof internals.setValidity !== 'function' || !input || !input.validity) return;
    if (input.validity.valid || this.disabled) {
      internals.setValidity({});
      return;
    }
    const flags: ValidityStateFlags = {};
    VALIDITY_FLAGS.forEach((flag) => { if (input.validity[flag]) flags[flag] = true; });
    internals.setValidity(flags, input.validationMessage || ' ', input);
  }

  private handleInput = (event: Event) => {
    const next = (event.target as HTMLInputElement).value;
    this.value = next;
    // Right away, not after the next render: a submit can follow at once.
    this.syncForm();
    this.dgarzInput.emit(next);
  };

  private handleChange = (event: Event) => {
    const next = (event.target as HTMLInputElement).value;
    this.value = next;
    this.syncForm();
    this.dgarzChange.emit(next);
  };

  render() {
    const labelled = this.label.trim().length > 0;
    const control = (
      <input
        ref={(el) => (this.inputEl = el)}
        type={this.type}
        name={this.name}
        value={this.value}
        placeholder={this.placeholder || undefined}
        disabled={this.disabled || this.fieldsetDisabled}
        readOnly={this.readonly}
        required={this.required}
        autocomplete={this.autocomplete}
        aria-invalid={this.invalid ? 'true' : 'false'}
        aria-label={labelled ? undefined : this.placeholder || 'Campo de texto'}
        onInput={this.handleInput}
        onChange={this.handleChange}
      />
    );

    // Wrap with <label> so SSR/hydration never depends on generated ids.
    return labelled ? (
      <label class="field">
        <span class="label-text">{this.label}</span>
        {control}
      </label>
    ) : (
      <div class="field">{control}</div>
    );
  }
}
