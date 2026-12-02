import { Component } from '@angular/core';
import { HeroComponent } from './components/hero/hero';
import { FeaturedTendersComponent } from './components/featured-tenders/featured-tenders';
import { SolutionsComponent } from './components/solutions/solutions';
import { AboutComponent } from './components/about/about';
import { ContactComponent } from './components/contact/contact';
import { FooterComponent } from '../../core/components/footer/footer';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    HeroComponent,
    FeaturedTendersComponent,
    SolutionsComponent,
    AboutComponent,
    ContactComponent,
    FooterComponent
  ],
  template: `
    <app-hero></app-hero>
    <app-featured-tenders></app-featured-tenders>
    <app-solutions></app-solutions>
    <app-about></app-about>
    <app-contact></app-contact>
    <app-footer></app-footer>
  `
})
export class HomeComponent {}
