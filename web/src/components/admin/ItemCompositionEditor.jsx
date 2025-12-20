import React from 'react';
import { View, Text, TextField, Button, Checkbox, Select } from 'reshaped';
import { Trash2, Plus, X } from 'lucide-react';

const ItemCompositionEditor = ({ value, onChange, title }) => {
    const handleAdd = () => {
        onChange([...(value || []), { name: '', count: 1 }]);
    };

    const handleChange = (index, field, val) => {
        const newValue = [...(value || [])];
        newValue[index] = { ...newValue[index], [field]: val };
        onChange(newValue);
    };

    const handleRemove = (index) => {
        const newValue = [...(value || [])];
        newValue.splice(index, 1);
        onChange(newValue);
    };

    return (
        <View gap={3}>
            {title && <Text variant="body-3" weight="bold">{title}</Text>}
            {(value || []).map((item, index) => (
                <View key={index} direction="row" gap={3} align="end">
                    <View grow>
                        <TextField
                            placeholder="Component Name"
                            value={item.name}
                            onChange={(e) => handleChange(index, 'name', e.value)}
                        />
                    </View>
                    <View width="100px">
                        <TextField
                            type="number"
                            placeholder="Qty"
                            value={item.count}
                            onChange={(e) => handleChange(index, 'count', parseInt(e.value) || 0)}
                        />
                    </View>
                    <Button
                        onClick={() => handleRemove(index)}
                        variant="ghost"
                        color="critical"
                    >
                        <Trash2 size={18} />
                    </Button>
                </View>
            ))}
            <Button onClick={handleAdd} variant="outline" fullWidth icon={<Plus size={18} />}>
                Add Component
            </Button>
        </View>
    );
};

export const CraftingEditor = ({ enabled, onToggle, items, onItemsChange }) => {
    return (
        <View gap={3}>
            <View direction="row" align="center" gap={3}>
                <Text variant="featured-3" color="primary">Crafting</Text>
                <Checkbox
                    name="craftable"
                    checked={enabled}
                    onChange={({ event }) => onToggle(event.target.checked)}
                >
                    Craftable
                </Checkbox>
            </View>
            {enabled && (
                <ItemCompositionEditor
                    title=""
                    value={items}
                    onChange={onItemsChange}
                />
            )}
        </View>
    );
};

export const SalvageEditor = ({ enabled, onToggle, items, onItemsChange }) => {
    return (
        <View gap={3}>
            <View direction="row" align="center" gap={3}>
                <Text variant="featured-3" color="primary">Salvage</Text>
                <Checkbox
                    name="salvageable"
                    checked={enabled}
                    onChange={({ event }) => onToggle(event.target.checked)}
                >
                    Salvageable
                </Checkbox>
            </View>
            {enabled && (
                <ItemCompositionEditor
                    title=""
                    value={items}
                    onChange={onItemsChange}
                />
            )}
        </View>
    );
};

export const RecycleEditor = ({ enabled, onToggle, items, onItemsChange }) => {
    return (
        <View gap={3}>
            <View direction="row" align="center" gap={3}>
                <Text variant="featured-3" color="primary">Recycle</Text>
                <Checkbox
                    name="recyclable"
                    checked={enabled}
                    onChange={({ event }) => onToggle(event.target.checked)}
                >
                    Recyclable
                </Checkbox>
            </View>
            {enabled && (
                <ItemCompositionEditor
                    title=""
                    value={items}
                    onChange={onItemsChange}
                />
            )}
        </View>
    );
};

export const UpgradeEditor = ({ enabled, onToggle, item, onItemChange }) => {
    // Helper to update specific fields on the item
    const update = (field, value) => {
        onItemChange({ ...item, [field]: value });
    };

    return (
        <View gap={3}>
            <View direction="row" align="center" gap={3}>
                <Text variant="featured-3" color="primary">Upgrade</Text>
                <Checkbox
                    name="upgradeable"
                    checked={enabled}
                    onChange={({ event }) => onToggle(event.target.checked)}
                >
                    Upgradeable
                </Checkbox>
            </View>
            {enabled && (
                <View gap={3}>
                    <View direction="row" gap={3}>
                        <View grow>
                            <TextField
                                placeholder="Upgrade To Internal Name"
                                value={item.upgrades_to || ''}
                                onChange={(e) => update('upgrades_to', e.value)}
                            />
                        </View>
                        <View grow>
                            <TextField
                                placeholder="Upgrade To Display Name"
                                value={item.upgrades_to_display || ''}
                                onChange={(e) => update('upgrades_to_display', e.value)}
                            />
                        </View>
                    </View>
                    <View direction="row" gap={3}>
                        <View grow>
                            <TextField
                                placeholder="Upgrade From Internal Name"
                                value={item.upgrades_from || ''}
                                onChange={(e) => update('upgrades_from', e.value)}
                            />
                        </View>
                        <View grow>
                            <TextField
                                placeholder="Upgrade From Display Name"
                                value={item.upgrades_from_display || ''}
                                onChange={(e) => update('upgrades_from_display', e.value)}
                            />
                        </View>
                    </View>
                    <Text variant="body-3" weight="bold">Upgrade Cost</Text>
                    <ItemCompositionEditor
                        title=""
                        value={item.upgrade_cost}
                        onChange={(val) => update('upgrade_cost', val)}
                    />
                </View>
            )}
        </View>
    );
};


export const CATEGORY_OPTIONS = [
    { value: 'Basic Material', label: 'Basic Material' },
    { value: 'Advanced Material', label: 'Advanced Material' },
    { value: 'Topside Material', label: 'Topside Material' },
    { value: 'Refined Material', label: 'Refined Material' },
    { value: 'Recyclable', label: 'Recyclable' },
    { value: 'Nature', label: 'Nature' },
    { value: 'Trinket', label: 'Trinket' },
    { value: 'Weapon', label: 'Weapon' },
    { value: 'Augment', label: 'Augment' },
    { value: 'Shield', label: 'Shield' },
    { value: 'Grenade', label: 'Grenade' },
    { value: 'Trap', label: 'Trap' },
    { value: 'Healing', label: 'Healing' },
];

export const CategoryEditor = ({ value, onChange }) => {
    // value is array of strings
    const handleAdd = (option) => {
        if (!value.includes(option.value)) {
            onChange([...value, option.value]);
        }
    };
    const handleRemove = (cat) => {
        onChange(value.filter(c => c !== cat));
    };

    return (
        <View gap={3}>
            <Select
                placeholder="Select Category"
                options={CATEGORY_OPTIONS}
                onChange={(e) => handleAdd(e)}
                value={null}
            />
            <View direction="row" gap={2} align="center" style={{ flexWrap: 'wrap' }}>
                {value.map(cat => (
                    <View key={cat} backgroundColor="neutral-faded" paddingInline={2} paddingBlock={1} borderRadius="medium" direction="row" gap={2} align="center">
                        <Text variant="caption-1">{cat}</Text>
                        <Button
                            icon={<X size={12} />}
                            size="medium"
                            variant="ghost"
                            onClick={() => handleRemove(cat)}
                        />
                    </View>
                ))}
            </View>
        </View>
    );
};

export default ItemCompositionEditor;
