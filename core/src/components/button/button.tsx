import { AttachInternals, Component, Event, h, Prop, State } from '@stencil/core';
import type { EventEmitter } from '@stencil/core';

/** Native action button. The default slot supplies the accessible label.
 *  Form-associated: with `type="submit"` or `type="reset"` it submits or
 *  resets the `<form>` it belongs to, like a native button. */
@Component({ tag: 'dgarz-button', styleUrl: 'button.css', shadow: true, formAssociated: true })
export class DgarzButton {
  @AttachInternals() internals!: ElementInternals;
  /** Disabled by an ancestor `<fieldset disabled>`. */
  @State() fieldsetDisabled = false;

  /** Visual emphasis of the action. */
  @Prop({ reflect: true }) variant: 'primary' | 'secondary' = 'primary';
  /** What activation does in a form: nothing (`button`, the default), submit
   *  it with validation (`submit`) or reset it (`reset`). */
  @Prop({ reflect: true }) type: 'button' | 'submit' | 'reset' = 'button';
  /** Prevents activation. */
  @Prop({ reflect: true }) disabled = false;
  /** Shows progress and prevents activation. */
  @Prop({ reflect: true }) loading = false;
  /** Translucent, blurred fill for use over images or color. Falls back to solid
   *  under prefers-reduced-transparency or without backdrop-filter support. */
  @Prop({ reflect: true }) glass = false;

  /** Emitted on activation; crosses the shadow boundary. */
  @Event({ eventName: 'dgarz-click', bubbles: true, composed: true, cancelable: false })
  dgarzClick!: EventEmitter<void>;

  formDisabledCallback(disabled: boolean) {
    this.fieldsetDisabled = disabled;
  }

  private handleClick = (event: MouseEvent) => {
    if (this.disabled || this.loading || this.fieldsetDisabled) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    this.dgarzClick.emit();
    const form = this.internals && this.internals.form;
    if (!form || this.type === 'button') return;
    // Prototype methods: a control named or with the id "reset"/"submit"
    // inside the form shadows form.reset / form.submit.
    const proto = HTMLFormElement.prototype;
    if (this.type === 'reset') proto.reset.call(form);
    else if (typeof proto.requestSubmit === 'function') proto.requestSubmit.call(form);
    else proto.submit.call(form);
  };

  render() {
    const off = this.disabled || this.loading || this.fieldsetDisabled;
    return (
      <button type="button" disabled={off}
        aria-busy={this.loading ? 'true' : 'false'} onClick={this.handleClick}>
        {this.loading && <span class="spinner" aria-hidden="true" />}
        <slot />
      </button>
    );
  }
}
