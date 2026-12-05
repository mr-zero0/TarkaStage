from enum import StrEnum
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]

# Ids and audio names become folder and file names under static/audio/<lang>/<module_id>/,
# so they are limited to path-safe characters.
Identifier = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]
AudioFile = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:ogg|mp3)$")]


class Mode(StrEnum):
    INTERACTIVE = "interactive"
    AUDIO_ONLY = "audio_only"
    NO_AUDIO = "no_audio"


# English plus the 22 Scheduled Languages of India, as IANA language subtags.
class LanguageCode(StrEnum):
    ENGLISH = "en"
    ASSAMESE = "as"
    BENGALI = "bn"
    BODO = "brx"
    DOGRI = "doi"
    GUJARATI = "gu"
    HINDI = "hi"
    KANNADA = "kn"
    KASHMIRI = "ks"
    KONKANI = "kok"
    MAITHILI = "mai"
    MALAYALAM = "ml"
    MANIPURI = "mni"
    MARATHI = "mr"
    NEPALI = "ne"
    ODIA = "or"
    PUNJABI = "pa"
    SANSKRIT = "sa"
    SANTALI = "sat"
    SINDHI = "sd"
    TAMIL = "ta"
    TELUGU = "te"
    URDU = "ur"


class Category(StrEnum):
    PHILOSOPHER = "philosopher"
    THOUGHT = "thought"
    SCHOOL = "school"


class Schema(BaseModel):
    # Content files are written by hand, so an unknown key is a typo and must fail loudly.
    model_config = ConfigDict(extra="forbid")


def _unique_ids(items: list, what: str) -> list:
    ids = [item.id for item in items]
    if len(ids) != len(set(ids)):
        raise ValueError(f"{what} ids must be unique")
    return items


class Visual(Schema):
    kind: Identifier
    params: dict[str, bool | int | float | str] = {}


class Slider(Schema):
    name: str
    min: float
    max: float
    step: float = Field(gt=0)
    default: float

    @model_validator(mode="after")
    def _default_sits_inside_a_real_range(self):
        if not self.min < self.max:
            raise ValueError("slider min must be below max")
        if not self.min <= self.default <= self.max:
            raise ValueError("slider default must lie between min and max")
        return self


class AudioCue(Schema):
    text: str = Field(min_length=1)
    start: float = Field(ge=0)
    end: float = Field(gt=0)

    @model_validator(mode="after")
    def _end_after_start(self):
        if self.end <= self.start:
            raise ValueError("cue end must be after start")
        return self


class Scene(Schema):
    id: Identifier
    text: Text
    audio: AudioFile | None = None
    cues: list[AudioCue] | None = Field(default=None, min_length=1)
    visual: Visual
    parameter: Slider | None = None


class DecisionOption(Schema):
    id: Identifier
    label: Text
    feedback: Text
    # What the stage shows for this answer. Without one, the question's picture stays.
    visual: Visual | None = None


class Decision(Schema):
    kind: Literal["decision"]
    prompt: Text
    # What the stage shows while the question is asked. Without one, the last scene's stays.
    visual: Visual | None = None
    options: list[DecisionOption] = Field(min_length=2)

    @field_validator("options")
    @classmethod
    def _option_ids_are_unique(cls, options):
        return _unique_ids(options, "option")


class SliderChallenge(Schema):
    kind: Literal["slider"]
    prompt: Text
    slider: Slider


class SceneTranslation(Schema):
    text: Text
    audio: AudioFile | None = None
    cues: list[AudioCue] | None = Field(default=None, min_length=1)


class OptionTranslation(Schema):
    label: Text
    feedback: Text


class ChallengeTranslation(Schema):
    prompt: Text
    options: dict[str, OptionTranslation] = {}


class TimelineEntry(Schema):
    period: Text
    event: Text


class SourceCitation(Schema):
    work: Text
    author: Text | None = None
    period: Text | None = None
    note: Text | None = None


class Translation(Schema):
    title: Text
    one_line_hook: Text
    everyday_analogy: Text
    core_steps: dict[str, SceneTranslation]
    interactive_challenge: ChallengeTranslation
    sources: list[SourceCitation] | None = Field(default=None, min_length=1)
    timeline: list[TimelineEntry] | None = Field(default=None, min_length=1)
    deeper_notes: Text | None = None


class PhilosophyModule(Schema):
    id: Identifier
    slug: Identifier
    category: Category
    tradition: Text
    title: Text
    one_line_hook: Text
    everyday_analogy: Text
    core_steps: list[Scene] = Field(min_length=3, max_length=5)
    interactive_challenge: Decision | SliderChallenge = Field(discriminator="kind")
    sources: list[SourceCitation] | None = Field(default=None, min_length=1)
    timeline: list[TimelineEntry] | None = Field(default=None, min_length=1)
    deeper_notes: Text | None = None
    translations: dict[LanguageCode, Translation] = {}

    @field_validator("core_steps")
    @classmethod
    def _scene_ids_are_unique(cls, scenes):
        return _unique_ids(scenes, "scene")

    @field_validator("translations")
    @classmethod
    def _english_lives_on_the_module(cls, translations):
        if LanguageCode.ENGLISH in translations:
            raise ValueError("English text belongs on the module itself, not under translations")
        return translations

    @model_validator(mode="after")
    def _translations_cover_the_module(self):
        scene_ids = {scene.id for scene in self.core_steps}
        challenge = self.interactive_challenge
        option_ids = (
            {option.id for option in challenge.options} if isinstance(challenge, Decision) else set()
        )
        for language, translation in self.translations.items():
            if set(translation.core_steps) != scene_ids:
                raise ValueError(f"translation '{language.value}' must cover exactly the module's scenes")
            if set(translation.interactive_challenge.options) != option_ids:
                raise ValueError(f"translation '{language.value}' must cover exactly the challenge options")
        return self

    @model_validator(mode="after")
    def _challenge_pictures_follow_the_last_scene(self):
        challenge = self.interactive_challenge
        if not isinstance(challenge, Decision):
            return self
        # The page draws a whole lesson with one kind of scene, so the challenge cannot bring another.
        kind = self.core_steps[-1].visual.kind
        pictures = [challenge.visual, *(option.visual for option in challenge.options)]
        if any(picture is not None and picture.kind != kind for picture in pictures):
            raise ValueError(f"a challenge picture must be of the kind '{kind}', like the last scene")
        return self
