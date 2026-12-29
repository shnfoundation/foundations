// The sections a content file can use by name. `npm run sections` writes SECTIONS.md from their files.
import { sections as added } from 'virtual:foundations/sections'
import CallToAction from './CallToAction.astro'
import Card from './Card.astro'
import Cards from './Cards.astro'
import Contact from './Contact.astro'
import Figure from './Figure.astro'
import Hero from './Hero.astro'
import LatestPosts from './LatestPosts.astro'
import Notice from './Notice.astro'
import OpeningHours from './OpeningHours.astro'
import Question from './Question.astro'
import Questions from './Questions.astro'
import Text from './Text.astro'
import TextWithImage from './TextWithImage.astro'
import Video from './Video.astro'

export const sections = {
  ...added,
  Hero,
  Text,
  TextWithImage,
  Cards,
  Card,
  CallToAction,
  Questions,
  Question,
  OpeningHours,
  LatestPosts,
  Contact,
  Notice,
  Figure,
  Video,
}
