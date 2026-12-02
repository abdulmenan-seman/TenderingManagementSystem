import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-bidder-support',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <section class="max-w-4xl space-y-6">
      <header class="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <h1 class="text-xl font-bold text-[#1b4380]">Vendor Help &amp; Guidelines</h1>
        <p class="text-xs text-slate-500 mt-0.5">Submission rules, document limits, and procurement support contacts</p>
      </header>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div class="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-3">
          <div class="flex items-center gap-2 text-[#1b4380]">
            <mat-icon class="text-emerald-600">rule</mat-icon>
            <h2 class="font-bold text-base">Bidding Rules</h2>
          </div>
          <ul class="text-xs text-slate-600 space-y-2 leading-relaxed list-disc pl-4">
            <li>Bids can only be submitted on tenders in <b>Published</b> status before the submission deadline.</li>
            <li>Each supplier company can maintain one active bid per tender.</li>
            <li>Supporting files up to <b>20 MB</b> each can be attached during submission or while bid status is <b>Submitted</b>.</li>
            <li>Withdrawing a bid is allowed only before evaluators begin review.</li>
          </ul>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-3">
          <div class="flex items-center gap-2 text-[#1b4380]">
            <mat-icon class="text-blue-600">support_agent</mat-icon>
            <h2 class="font-bold text-base">Procurement Support Desk</h2>
          </div>
          <p class="text-xs text-slate-600 leading-relaxed">
            For tender clarification requests, technical document issues, or profile verification:
          </p>
          <div class="space-y-2 text-xs text-slate-700 pt-1">
            <p class="flex items-center gap-2">
              <mat-icon class="!w-4 !h-4 !text-base text-slate-500">mail</mat-icon>
              <span>procurement&#64;procurex.com</span>
            </p>
            <p class="flex items-center gap-2">
              <mat-icon class="!w-4 !h-4 !text-base text-slate-500">schedule</mat-icon>
              <span>Monday – Friday, 08:30 – 17:30</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  `
})
export class BidderSupportComponent {}
