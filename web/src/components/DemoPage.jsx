import React, { useEffect, useState } from 'react';
import { View, Text, Container, Card, Divider, TextField, Button } from 'reshaped';
import logo from '../assets/logo.svg';

const DemoPage = () => {
    const [items, setItems] = useState([]);
    const [error, setError] = useState(null);

    const fetchItems = () => {
        fetch('/api/items')
            .then(res => res.json())
            .then(data => {
                if (data.data) {
                    setItems(data.data);
                }
            })
            .catch(err => setError(err.message));
    };

    useEffect(() => {
        fetchItems();
    }, []);

    return (
        <Container width="600px" align="center">
            <View
                align="center"
                justify="center"
                height="100vh"
                gap={6}
                paddingBlock={12}
            >
                <View
                    as="img"
                    src={logo}
                    alt="Speranza Research Group Logo"
                    width="80px"
                    height="80px"
                    attributes={{ style: { opacity: 0.9 } }}
                />

                <View gap={2} align="center">
                    <Text variant="title-3" weight="bold" color="neutral-faded">
                        SPERANZA RESEARCH GROUP
                    </Text>
                    <Text variant="body-2" color="neutral-faded">
                        System Status: {items.length > 0 ? 'Online' : 'Connecting...'}
                    </Text>
                </View>

                {items.length > 0 && (
                    <View gap={3} width="100%">
                        <Divider />
                        <Text variant="body-3" weight="bold" color="neutral-faded">LATEST MARKET DATA</Text>
                        {items.map((item) => (
                            <Card key={item.id}>
                                <View direction="row" justify="space-between" align="center" padding={3}>
                                    <View>
                                        <Text weight="bold">{item.displayed_name || item.name}</Text>
                                        <Text variant="body-3" color="neutral-faded">{item.name}</Text>
                                    </View>
                                    <Text color="primary" weight="bold">${item.sell_price}</Text>
                                </View>
                            </Card>
                        ))}
                    </View>
                )}
            </View>
        </Container>
    );
};

export default DemoPage;
